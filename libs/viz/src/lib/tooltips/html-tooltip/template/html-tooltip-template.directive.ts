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
  signal,
  untracked,
} from '@angular/core';
import { ChartLayoutService } from '../../../charts/chart/chart-layout.service';
import {
  ChartClick,
  ChartInteractionService,
} from '../../../interaction/chart-interaction.service';
import { InteractionState } from '../../../interaction/interaction-action';
import { InteractionFor } from '../../../interaction/interaction-for';
import {
  InteractionTemplateContext,
  getInteractionOf,
} from '../../../interaction/interaction-template-context';
import { ChartPoint } from '../../../interaction/marks-interaction';
import { getClientPoint } from './get-client-point';
import { VicHtmlTooltipTemplateConfigBuilder } from './html-tooltip-template-builder';
import {
  HtmlTooltipTemplateConfig,
  HtmlTooltipTemplateConfigFunction,
} from './html-tooltip-template-config';

/** What the tooltip shows. */
interface Shown<TInteraction> {
  readonly config: HtmlTooltipTemplateConfig;
  readonly interaction: TInteraction;
  readonly state: InteractionState;
}

interface OpenTooltip<TInteraction> {
  readonly canUnpin: boolean;
  readonly hasBackdrop: boolean;
  readonly interaction: WritableSignal<TInteraction>;
  readonly overlayRef: OverlayRef;
  panelClass: readonly string[];
  readonly positionStrategy: FlexibleConnectedPositionStrategy;
}

const DEFAULT_CONFIG = new VicHtmlTooltipTemplateConfigBuilder().getConfig();

/**
 * Shows a template in a tooltip for the active datum of a marks component, which is the pinned one
 *  if there is one and otherwise the hovered one. Takes the config of the marks component, and
 *  can be anywhere inside the chart. The template receives the interaction.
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
 */
@Directive({ selector: 'ng-template[vicHtmlTooltip]' })
export class HtmlTooltipTemplateDirective<TConfig> {
  /** The config of the marks component that the tooltip is for. */
  readonly vicHtmlTooltip = input.required<TConfig>();
  /**
   * The options of the tooltip, or a function that returns them for an interaction and its state.
   *  If the function returns null, no tooltip is shown.
   */
  readonly vicHtmlTooltipOptions = input<
    | HtmlTooltipTemplateConfig
    | HtmlTooltipTemplateConfigFunction<InteractionFor<TConfig>>
    | undefined
  >();

  private readonly document = inject(DOCUMENT);
  private readonly layout = inject(ChartLayoutService);
  private readonly ngZone = inject(NgZone);
  private readonly overlay = inject(Overlay);
  private readonly service = inject(ChartInteractionService);
  private readonly template =
    inject<TemplateRef<InteractionTemplateContext<InteractionFor<TConfig>>>>(
      TemplateRef
    );
  private readonly viewContainer = inject(ViewContainerRef);

  private readonly active = getInteractionOf(
    this.vicHtmlTooltip,
    this.service.active
  );
  private readonly pinned = getInteractionOf(
    this.vicHtmlTooltip,
    this.service.pinned
  );
  /** Where the click was that pinned the datum, or null if this tooltip has not pinned one. */
  private readonly pinnedAt = signal<ChartPoint | null>(null);

  private readonly shown = computed<Shown<InteractionFor<TConfig>> | null>(
    () => {
      const interaction = this.active();
      if (!interaction) return null;
      const state = this.pinned() ? 'pinned' : 'hovered';
      const config = this.getConfig(interaction, state);
      return config && { config, interaction, state };
    }
  );

  /** The point that the tooltip is attached to, in chart coordinates. */
  private readonly anchor = computed<ChartPoint | null>(() => {
    const shown = this.shown();
    if (!shown) return null;
    const { config, interaction, state } = shown;
    if (config.anchor === 'mark') return interaction.anchor;
    const point = state === 'pinned' ? this.pinnedAt() : this.service.pointer();
    return point ?? interaction.anchor;
  });

  private open: OpenTooltip<InteractionFor<TConfig>> | null = null;

  // Angular reads only the types of the parameters, to type the variable of the template.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  static ngTemplateContextGuard<TConfig>(
    _directive: HtmlTooltipTemplateDirective<TConfig>,
    _context: unknown
  ): _context is InteractionTemplateContext<InteractionFor<TConfig>> {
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
      const isPinned = !!this.pinned();
      const isAnyPinned = !!this.service.pinned();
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
    interaction: InteractionFor<TConfig>,
    state: InteractionState
  ): HtmlTooltipTemplateConfig | null {
    const options = this.vicHtmlTooltipOptions() ?? DEFAULT_CONFIG;
    return typeof options === 'function'
      ? options(interaction, state)
      : options;
  }

  private onClick({ interaction, point }: ChartClick): void {
    if (!interaction || interaction.config !== this.vicHtmlTooltip()) return;
    const config = this.getConfig(
      interaction as InteractionFor<TConfig>,
      'hovered'
    );
    if (!config?.pinOnClick) return;
    this.pinnedAt.set(point);
    this.service.pin(interaction);
  }

  /** Unpins the datum if this tooltip has pinned it. */
  private releasePin(): void {
    if (untracked(this.pinnedAt) && untracked(this.pinned)) {
      this.service.unpin();
    }
  }

  private show({
    config,
    interaction,
    state,
  }: Shown<InteractionFor<TConfig>>): void {
    // The options can change while a datum is pinned. A datum that this tooltip has pinned can be
    //  unpinned whatever they are, because nothing else would unpin it.
    const canUnpin =
      state === 'pinned' && (config.pinOnClick || this.pinnedAt() !== null);
    const hasBackdrop = canUnpin && config.hasBackdrop;
    // What closes an overlay is set when it is created.
    if (
      this.open?.canUnpin !== canUnpin ||
      this.open.hasBackdrop !== hasBackdrop
    ) {
      this.close();
    }
    if (this.open) {
      this.open.interaction.set(interaction);
    } else {
      this.open = this.create(interaction, canUnpin, hasBackdrop);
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
    interaction: InteractionFor<TConfig>,
    canUnpin: boolean,
    hasBackdrop: boolean
  ): OpenTooltip<InteractionFor<TConfig>> {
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
    if (canUnpin) {
      overlayRef.backdropClick().subscribe(() => this.service.unpin());
      // The CDK gives a key only to the topmost overlay that listens. A tooltip that is not
      //  pinned does not listen, so that it does not keep Escape from a dialog below it.
      overlayRef.keydownEvents().subscribe((event) => {
        if (event.key === 'Escape') this.service.unpin();
      });
    }
    const current = signal(interaction);
    overlayRef.attach(
      new TemplatePortal(
        this.template,
        this.viewContainer,
        new InteractionTemplateContext(current.asReadonly())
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
      canUnpin,
      hasBackdrop,
      interaction: current,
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
