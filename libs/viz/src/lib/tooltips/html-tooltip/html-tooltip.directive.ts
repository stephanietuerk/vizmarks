import {
  FlexibleConnectedPositionStrategy,
  Overlay,
  OverlayRef,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Directive,
  NgZone,
  TemplateRef,
  ViewContainerRef,
  WritableSignal,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { ChartLayoutService } from '../../charts/chart/chart-layout.service';
import {
  ChartClick,
  ChartInteractionService,
} from '../../interaction/chart-interaction.service';
import { ActiveMarkState } from '../../interaction/mark-action';
import { MarkRecordFor } from '../../interaction/mark-record-for';
import {
  ActiveMarkTemplateContext,
  getMarkRecordOf,
} from '../../interaction/active-mark-template-context';
import { ChartPoint, MarkRecord } from '../../interaction/mark-record';
import { VicHtmlTooltipConfigBuilder } from './config/html-tooltip-builder';
import {
  HtmlTooltipConfig,
  HtmlTooltipConfigFunction,
} from './config/html-tooltip-config';
import { getClientPoint } from './get-client-point';

/** What the tooltip shows. */
interface Shown<TMarkRecord> {
  readonly config: HtmlTooltipConfig<TMarkRecord>;
  readonly markRecord: TMarkRecord;
  readonly state: ActiveMarkState;
}

/** What Escape does to the tooltip, or null if the tooltip does not listen for it. */
type EscapeEffect = 'hide' | 'unpin' | null;

/** What decides whether a tooltip that Escape has hidden stays hidden. */
interface HoverSource {
  readonly markRecord: MarkRecord | null;
  readonly pointer: ChartPoint | null;
}

interface OpenTooltip<TMarkRecord> {
  readonly escapeEffect: EscapeEffect;
  readonly hasBackdrop: boolean;
  readonly markRecord: WritableSignal<TMarkRecord>;
  readonly overlayRef: OverlayRef;
  panelClass: readonly string[];
  readonly positionStrategy: FlexibleConnectedPositionStrategy;
}

const DEFAULT_CONFIG = new VicHtmlTooltipConfigBuilder().getConfig();

/**
 * Shows a template in a tooltip for the active mark of a marks component, which is the pinned mark
 *  if there is one, and otherwise the hovered mark. Takes the config of the marks component, and
 *  can be anywhere inside the chart. The template receives the mark record.
 *
 * ```html
 * <vic-xy-chart [config]="chartConfig">
 *   <ng-container svg-elements>
 *     <svg:g vic-primary-marks-bars [config]="barsConfig" />
 *   </ng-container>
 *   <ng-template [vicHtmlTooltip]="barsConfig" let-bar>
 *     <p>{{ bar.formatted.x }}</p>
 *   </ng-template>
 * </vic-xy-chart>
 * ```
 *
 * The tooltip does not receive pointer events unless it is pinned.
 *
 * Escape unpins a mark that the tooltip has pinned, and hides the tooltip of a hovered mark until
 *  the pointer moves to another mark, or leaves the mark and returns.
 */
@Directive({ selector: 'ng-template[vicHtmlTooltip]' })
export class HtmlTooltipDirective<TConfig> {
  /** The config of the marks component that the tooltip is for. */
  readonly vicHtmlTooltip = input.required<TConfig>();
  /**
   * The options of the tooltip, or a function that returns them for a mark record and its state.
   *  If the function returns null, no tooltip is shown.
   */
  readonly vicHtmlTooltipOptions = input<
    | HtmlTooltipConfig<MarkRecordFor<TConfig>>
    | HtmlTooltipConfigFunction<MarkRecordFor<TConfig>>
    | undefined
  >();

  private readonly document = inject(DOCUMENT);
  private readonly layout = inject(ChartLayoutService);
  private readonly ngZone = inject(NgZone);
  private readonly overlay = inject(Overlay);
  private readonly service = inject(ChartInteractionService);
  private readonly template =
    inject<TemplateRef<ActiveMarkTemplateContext<MarkRecordFor<TConfig>>>>(
      TemplateRef
    );
  private readonly viewContainer = inject(ViewContainerRef);

  private readonly activeMark = getMarkRecordOf(
    this.vicHtmlTooltip,
    this.service.activeMark
  );
  private readonly hoveredMark = getMarkRecordOf(
    this.vicHtmlTooltip,
    this.service.hoveredMark
  );
  private readonly pinnedMark = getMarkRecordOf(
    this.vicHtmlTooltip,
    this.service.pinnedMark
  );
  /** Where the click was that pinned the mark, or null if this tooltip has not pinned one. */
  private readonly pinnedAt = signal<ChartPoint | null>(null);

  /**
   * Whether Escape has hidden the tooltip of the hovered mark. Set by Escape, and reset when the
   *  pointer moves off the mark. A draw while the pointer does not move changes nothing, even if
   *  another mark is hovered after it.
   */
  private readonly isHidden = linkedSignal<HoverSource, boolean>({
    source: () => ({
      markRecord: this.hoveredMark(),
      pointer: this.service.pointer(),
    }),
    computation: ({ markRecord, pointer }, previous) =>
      !!previous?.value &&
      (pointer === previous.source.pointer ||
        isSameMark(markRecord, previous.source.markRecord)),
  });

  private readonly shown = computed<Shown<MarkRecordFor<TConfig>> | null>(
    () => {
      // Read first, so that it is also reset when the pointer leaves and no mark is active.
      const isHidden = !this.service.pinnedMark() && this.isHidden();
      const markRecord = this.activeMark();
      if (!markRecord || isHidden) return null;
      const state = this.pinnedMark() ? 'pinned' : 'hovered';
      const config = this.getConfig(markRecord, state);
      return config && { config, markRecord, state };
    }
  );

  /** The point that the tooltip is attached to, in chart coordinates. */
  private readonly anchor = computed<ChartPoint | null>(() => {
    const shown = this.shown();
    if (!shown) return null;
    const { config, markRecord, state } = shown;
    if (typeof config.anchor === 'function') return config.anchor(markRecord);
    if (config.anchor === 'mark') return markRecord.anchor;
    const point = state === 'pinned' ? this.pinnedAt() : this.service.pointer();
    return point ?? markRecord.anchor;
  });

  private open: OpenTooltip<MarkRecordFor<TConfig>> | null = null;

  // Angular reads only the types of the parameters, to type the variable of the template.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  static ngTemplateContextGuard<TConfig>(
    _directive: HtmlTooltipDirective<TConfig>,
    _context: unknown
  ): _context is ActiveMarkTemplateContext<MarkRecordFor<TConfig>> {
    return true;
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */

  constructor() {
    const removeClickHandler = this.service.onClick((click) =>
      this.onClick(click)
    );
    inject(DestroyRef).onDestroy(() => {
      removeClickHandler();
      this.releasePin();
      this.close();
    });

    effect(() => {
      const shown = this.shown();
      const isPinned = !!this.pinnedMark();
      const isAnyPinned = !!this.service.pinnedMark();
      untracked(() => {
        if (shown) {
          this.show(shown);
        } else {
          this.close();
          // Nothing is shown that could be used to unpin.
          if (isPinned) this.releasePin();
        }
        if (!isAnyPinned) this.pinnedAt.set(null);
      });
    });

    // Runs when the content is rendered, because the position depends on its size.
    afterRenderEffect(() => {
      this.shown();
      this.anchor();
      untracked(() => this.updatePosition());
    });
  }

  private readonly updatePosition = (): void => {
    this.open?.overlayRef.updatePosition();
  };

  private getConfig(
    markRecord: MarkRecordFor<TConfig>,
    state: ActiveMarkState
  ): HtmlTooltipConfig<MarkRecordFor<TConfig>> | null {
    const options:
      | HtmlTooltipConfig<MarkRecordFor<TConfig>>
      | HtmlTooltipConfigFunction<MarkRecordFor<TConfig>> =
      this.vicHtmlTooltipOptions() ?? DEFAULT_CONFIG;
    return typeof options === 'function' ? options(markRecord, state) : options;
  }

  private onClick({ markRecord, point }: ChartClick): void {
    if (!markRecord || markRecord.config !== this.vicHtmlTooltip()) return;
    const config = this.getConfig(
      markRecord as MarkRecordFor<TConfig>,
      'hovered'
    );
    if (!config?.pinOnClick) return;
    this.isHidden.set(false);
    this.pinnedAt.set(point);
    this.service.pin(markRecord);
  }

  /** Unpins the mark if this tooltip has pinned it. */
  private releasePin(): void {
    if (untracked(this.pinnedAt) && untracked(this.pinnedMark)) {
      this.service.unpin();
    }
  }

  private show({
    config,
    markRecord,
    state,
  }: Shown<MarkRecordFor<TConfig>>): void {
    // The options can change while a mark is pinned. A mark that this tooltip has pinned can be
    //  unpinned whatever they are, because nothing else would unpin it.
    const canUnpin =
      state === 'pinned' && (config.pinOnClick || this.pinnedAt() !== null);
    const hasBackdrop = canUnpin && config.hasBackdrop;
    // A mark that something else has pinned is left to it.
    const escapeEffect =
      state === 'hovered' ? 'hide' : canUnpin ? 'unpin' : null;
    // What closes an overlay is set when it is created.
    if (
      this.open?.escapeEffect !== escapeEffect ||
      this.open.hasBackdrop !== hasBackdrop
    ) {
      this.close();
    }
    if (this.open) {
      this.open.markRecord.set(markRecord);
    } else {
      this.open = this.create(markRecord, escapeEffect, hasBackdrop);
    }
    const { overlayRef, panelClass, positionStrategy } = this.open;
    overlayRef.removePanelClass([...panelClass]);
    overlayRef.addPanelClass([...config.panelClass]);
    this.open.panelClass = config.panelClass;
    overlayRef.updateSize(config.size);
    overlayRef.overlayElement.style.pointerEvents =
      state === 'pinned' ? 'auto' : 'none';
    positionStrategy.withPositions([...config.positions]);
  }

  private create(
    markRecord: MarkRecordFor<TConfig>,
    escapeEffect: EscapeEffect,
    hasBackdrop: boolean
  ): OpenTooltip<MarkRecordFor<TConfig>> {
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.getOrigin())
      .withPositions([...DEFAULT_CONFIG.positions])
      .withFlexibleDimensions(false)
      .withPush(false);
    const overlayRef = this.overlay.create({
      backdropClass: 'vic-html-tooltip-backdrop',
      hasBackdrop,
      positionStrategy,
    });
    overlayRef.backdropClick().subscribe(() => this.service.unpin());
    if (escapeEffect) {
      // The CDK gives a key only to the topmost overlay that listens. If the chart is in a dialog,
      //  Escape closes the tooltip first, and reaches the dialog once no tooltip is open.
      overlayRef.keydownEvents().subscribe((event) => {
        if (event.key !== 'Escape') return;
        if (escapeEffect === 'unpin') this.service.unpin();
        else this.isHidden.set(true);
      });
    }
    const current = signal(markRecord);
    overlayRef.attach(
      new TemplatePortal(
        this.template,
        this.viewContainer,
        new ActiveMarkTemplateContext(current.asReadonly())
      )
    );
    this.ngZone.runOutsideAngular(() => {
      // Captures, because the scroll events of elements that contain the chart do not bubble.
      this.document.addEventListener('scroll', this.updatePosition, {
        capture: true,
        passive: true,
      });
    });
    return {
      escapeEffect,
      hasBackdrop,
      markRecord: current,
      overlayRef,
      panelClass: [],
      positionStrategy,
    };
  }

  /**
   * Returns the anchor as an origin for the overlay. The CDK reads it each time it positions the
   *  overlay, so it follows the anchor and the chart's place in the window.
   */
  private getOrigin(): ChartPoint {
    const getPoint = () => this.getClientAnchor();
    return {
      get x() {
        return getPoint().x;
      },
      get y() {
        return getPoint().y;
      },
    };
  }

  private getClientAnchor(): ChartPoint {
    const svg = untracked(this.layout.svgElement);
    const anchor = untracked(this.anchor);
    return svg && anchor ? getClientPoint(svg, anchor) : { x: 0, y: 0 };
  }

  private close(): void {
    this.document.removeEventListener('scroll', this.updatePosition, {
      capture: true,
    });
    this.open?.overlayRef.dispose();
    this.open = null;
  }
}

/** Whether two records describe the same mark, in the way that a pinned mark is found again. */
function isSameMark(a: MarkRecord | null, b: MarkRecord | null): boolean {
  return !!a && !!b && a.index === b.index && a.datum === b.datum;
}
