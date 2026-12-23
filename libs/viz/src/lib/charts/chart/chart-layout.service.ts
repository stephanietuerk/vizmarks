import {
  DestroyRef,
  Injectable,
  NgZone,
  Signal,
  computed,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isEqual } from 'lodash-es';
import {
  BehaviorSubject,
  EMPTY,
  Observable,
  auditTime,
  defer,
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  switchMap,
} from 'rxjs';
import { Dimensions, ElementSpacing } from '../../core/types/layout';
import { ScalingStrategy } from './config/chart-builder';
import { ChartConfig } from './config/chart-config';

export interface Ranges {
  x: [number, number];
  y: [number, number];
}

/**
 * Controls chart layout state: config, scaling strategy, SVG dimensions,
 *  ranges, margin, transition duration, and a reference to the chart's SVG element.
 *
 * Provided at the chart component level so that the chart and any content projected
 *  into it share a single instance.
 *
 * State is held in signals. `ranges$` is the one observable member, for marks that must
 *  redraw at the moment the ranges change.
 */
@Injectable()
export class ChartLayoutService {
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private readonly _config = signal<ChartConfig | null>(null, {
    equal: isEqual,
  });
  /** Rounded border-box width of the chart container, for 'responsive-width'. */
  private readonly measuredWidth = signal<number | null>(null);
  private readonly _svgElement = signal<SVGSVGElement | null>(null);
  private containerConnected = false;

  /**
   * Emits after every write to layout state. `ranges$` and `strategy$` re-read their
   *  signal on each emission; being a BehaviorSubject, it also gives new
   *  subscribers the current value immediately.
   */
  private readonly stateChanged = new BehaviorSubject<void>(undefined);

  /** The chart's SVG element, or null until the chart component has initialized. */
  readonly svgElement: Signal<SVGSVGElement | null> =
    this._svgElement.asReadonly();

  readonly config: Signal<ChartConfig | null> = this._config.asReadonly();

  readonly strategy: Signal<ScalingStrategy | undefined> = computed(
    () => this.config()?.scalingStrategy
  );

  readonly configuredWidth: Signal<number | null | undefined> = computed(
    () => this.config()?.width
  );

  readonly configuredMinWidth: Signal<number | null | undefined> = computed(
    () => this.config()?.minWidth
  );

  readonly configuredHeight: Signal<number | null | undefined> = computed(
    () => this.config()?.height
  );

  readonly margin: Signal<ElementSpacing | undefined> = computed(
    () => this.config()?.margin,
    { equal: isEqual }
  );

  readonly transitionDuration: Signal<number | undefined> = computed(
    () => this.config()?.transitionDuration
  );

  private readonly aspectRatio = computed(() => {
    const c = this.config();
    if (!c) return null;
    return (
      c.aspectRatio ??
      (typeof c.width === 'number' &&
      typeof c.height === 'number' &&
      c.height !== 0
        ? c.width / c.height
        : null)
    );
  });

  private readonly width = computed(() => {
    const c = this.config();
    if (!c) return null;
    switch (c.scalingStrategy) {
      case 'responsive-width':
        return this.measuredWidth();
      case 'viewbox':
        return c.viewBoxX;
      default:
        return c.width;
    }
  });

  private readonly height = computed(() => {
    const c = this.config();
    if (!c) return null;
    if (c.scalingStrategy === 'responsive-width' && !c.isFixedHeight) {
      const width = this.width();
      const aspectRatio = this.aspectRatio();
      return width === null || aspectRatio === null
        ? null
        : width / aspectRatio;
    }
    return c.scalingStrategy === 'viewbox' ? c.viewBoxY : c.height;
  });

  /**
   * The SVG's width and height. Holds its last valid value while the computed
   *  width or height is not a positive number (for example before the first
   *  measurement in 'responsive-width'), and is null until the first valid value.
   */
  readonly svgDimensions: Signal<Dimensions | null> = linkedSignal<
    { width: number | null; height: number | null },
    Dimensions | null
  >({
    source: () => ({ width: this.width(), height: this.height() }),
    computation: ({ width, height }, previous) =>
      width !== null && height !== null && width > 0 && height > 0
        ? { width, height }
        : (previous?.value ?? null),
    equal: isEqual,
  }).asReadonly();

  readonly ranges: Signal<Ranges | null> = computed(
    () => {
      const dims = this.svgDimensions();
      const margin = this.margin();
      if (!dims || !margin) return null;
      return this.getRangesFromSvgDimensions(dims, margin);
    },
    { equal: isEqual }
  );

  /**
   * A synchronous view of `ranges`, for marks that must draw at the moment the ranges
   *  change. Emits on subscription once ranges exist. Use `ranges` for anything that only
   *  needs the latest value.
   *
   * An effect on `ranges` is not equivalent: effects run later in change detection and
   *  coalesce writes. If an XY chart's size and its marks' config change together, the
   *  marks must draw twice, first without a transition for the new ranges and then with one
   *  for the new data. With effects they draw once, and the transition is lost.
   */
  readonly ranges$: Observable<Ranges> = this.fromState(this.ranges).pipe(
    shareReplay(1)
  );

  private readonly strategy$: Observable<ScalingStrategy> = this.fromState(
    this.strategy
  );

  /**
   * Sets the chart config. Nullish values are ignored, and a config that is
   *  deep-equal to the current one does not change any state.
   */
  setConfig(config: ChartConfig | null | undefined): void {
    if (!config) return;
    this._config.set(config);
    this.notifyStateChanged();
  }

  /**
   * Gives the service the chart's container and SVG elements. The container's
   *  width is observed while the scaling strategy is 'responsive-width'.
   */
  connectElements(container: HTMLElement, svg: SVGSVGElement): void {
    this._svgElement.set(svg);
    if (this.containerConnected) return;
    this.containerConnected = true;
    this.strategy$
      .pipe(
        switchMap((strategy) =>
          strategy === 'responsive-width'
            ? defer(() => {
                // Do not size from a measurement taken during an earlier
                // 'responsive-width' period; wait for a fresh one.
                this.measuredWidth.set(null);
                return this.observeElementWidth(container);
              })
            : EMPTY
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((width) => {
        this.measuredWidth.set(width);
        this.notifyStateChanged();
      });
  }

  getViewBoxScale(): { x: number; y: number } {
    const svg = untracked(this.svgElement);
    if (!svg?.viewBox?.baseVal) {
      return { x: 1, y: 1 };
    }
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return {
      x: vb.width / rect.width,
      y: vb.height / rect.height,
    };
  }

  private notifyStateChanged(): void {
    // Untracked so that an effect calling this does not depend on what subscribers read.
    untracked(() => this.stateChanged.next());
  }

  /**
   * A synchronous observable view of a layout signal, which skips nullish values.
   */
  private fromState<T>(source: Signal<T>): Observable<NonNullable<T>> {
    return this.stateChanged.pipe(
      map(() => untracked(source)),
      filter((value) => value !== null && value !== undefined),
      distinctUntilChanged()
    ) as Observable<NonNullable<T>>;
  }

  private observeElementWidth(element: HTMLElement): Observable<number> {
    return new Observable<number>((subscriber) => {
      const ro = this.ngZone.runOutsideAngular(
        () =>
          new ResizeObserver((entries) => {
            const e = entries[0];
            const w =
              (Array.isArray(e.borderBoxSize)
                ? e.borderBoxSize[0]?.inlineSize
                : // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  (e as any).borderBoxSize?.inlineSize) ?? e.contentRect.width;
            this.ngZone.run(() => subscriber.next(w));
          })
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ro.observe(element, { box: 'border-box' as any });
      return () => {
        ro.unobserve(element);
        ro.disconnect();
      };
    }).pipe(
      map((w) => Math.round(w)),
      auditTime(0),
      distinctUntilChanged()
    );
  }

  private getRangesFromSvgDimensions(
    dim: Dimensions,
    margin: ElementSpacing
  ): Ranges {
    return {
      x: [margin.left, dim.width - margin.right],
      y: [dim.height - margin.bottom, margin.top],
    };
  }
}

/**
 * The parts of `ChartLayoutService` that marks read. Leaves out the methods that only the
 *  chart component calls.
 */
export type ChartLayoutReader = Omit<
  ChartLayoutService,
  'setConfig' | 'connectElements'
>;
