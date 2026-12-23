import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  OutputRef,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Area, area, least, select, Selection, sort, Transition } from 'd3';
import { BehaviorSubject, filter } from 'rxjs';
import { requireLayoutValue } from '../charts/chart/require-layout-value';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import {
  formatPositionValue,
  scaleFitsPosition,
} from '../data-dimensions/chart-position';
import { connectInteractiveMark } from '../interaction/connect-interactive-mark';
import { ExternalActionFor } from '../interaction/external-action';
import { InteractionAction } from '../interaction/interaction-action';
import { InteractiveMark } from '../interaction/interactive-mark';
import { ChartPoint } from '../interaction/mark-interaction';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  StackedAreaConfig,
  StackedAreaDatum,
  StackedAreaPoint,
} from './config/stacked-area-config';
import {
  getPointsAtSameX,
  getRowPoints,
  getStackedAreaInteractionDatum,
  StackedAreaInteraction,
  StackedAreaRowPoint,
} from './stacked-area-interaction';

// Ideally we would be able to use generic T with the component, but Angular doesn't yet support this, so we use unknown instead
// https://github.com/angular/angular/issues/46815, https://github.com/angular/angular/pull/47461
export const STACKED_AREA = new InjectionToken<
  StackedAreaComponent<unknown, DataValue>
>('StackedAreaComponent');

export interface StackedAreaTooltipDatum<
  Datum,
  TCategoricalValue extends DataValue,
> {
  datum: Datum;
  color: string;
  values: {
    x: string;
    y: string;
    color: TCategoricalValue;
  };
}

type StackedAreaSvgElements = 'area';

export type StackedAreaSelection<CategoricalDomain extends DataValue> =
  Selection<
    SVGPathElement,
    StackedAreaDatum<CategoricalDomain>,
    SVGGElement,
    unknown
  >;

@Component({
  selector: '[vic-primary-marks-stacked-area]',
  template: '',
  styleUrls: ['./stacked-area.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: StackedAreaComponent },
    { provide: STACKED_AREA, useExisting: StackedAreaComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[style.mix-blend-mode]': 'config.spec.mixBlendMode',
  },
})
export class StackedAreaComponent<
  Datum,
  TCategoricalValue extends DataValue,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
>
  extends VicXyPrimaryMarks<
    Datum,
    StackedAreaConfig<Datum, TCategoricalValue>,
    XyMarkScales<DataValue | null | undefined, DataValue | null | undefined>
  >
  implements InteractiveMark<StackedAreaInteraction<Datum, TCategoricalValue>>
{
  /** What happens to the areas while a datum of one of them is hovered or pinned. */
  readonly actions = input<
    readonly InteractionAction<
      StackedAreaInteraction<Datum, TCategoricalValue>,
      NoInfer<this>
    >[]
  >([]);
  /**
   * A piece of state from outside the chart that changes how the areas look, for example, which
   *  legend entry is hovered. `externalActions` say what it does. Null or undefined does nothing.
   */
  readonly external = input<TExternal | null | undefined>();
  /** What happens to the areas while `external` has a value. */
  readonly externalActions = input<
    readonly ExternalActionFor<TExternal, this>[]
  >([]);
  private readonly interactions = connectInteractiveMark<
    StackedAreaInteraction<Datum, TCategoricalValue>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the interaction of the hovered area at the x value that is closest to the pointer, or
   *  null when no area is hovered. Emits again for the same datum if the areas are drawn while
   *  it is hovered.
   */
  readonly hoveredChange: OutputRef<StackedAreaInteraction<
    Datum,
    TCategoricalValue
  > | null> = outputFromObservable(this.interactions.hoveredChange$);
  /**
   * Emits the interaction of the datum that is pinned, or null when no datum of these areas is.
   *  Emits again for the same datum if the areas are drawn while it is pinned.
   */
  readonly pinnedChange: OutputRef<StackedAreaInteraction<
    Datum,
    TCategoricalValue
  > | null> = outputFromObservable(this.interactions.pinnedChange$);
  area: Area<StackedAreaPoint<TCategoricalValue>>;
  areas: StackedAreaSelection<TCategoricalValue>;
  /** Null until the areas are first drawn. */
  stackedAreas =
    new BehaviorSubject<StackedAreaSelection<TCategoricalValue> | null>(null);
  stackedAreas$ = this.stackedAreas
    .asObservable()
    .pipe(filter((s) => s !== null));
  /** The config and scales of the last draw, which the areas in the DOM were made from. */
  private drawnFrom: Pick<this, 'config' | 'scales'> | undefined;
  protected elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  get class(): Record<StackedAreaSvgElements, string> {
    return {
      area: this.config.spec.marksClass + '-area',
    };
  }

  setChartScalesFromRanges(useTransition: boolean): void {
    const x = this.config.x.scaleForRange(this.ranges.x);
    const y = this.config.y.scaleForRange(this.ranges.y);
    this.chartScales.updateScales({
      x,
      y,
      kinds: { x: this.config.x.kind, y: this.config.y.kind },
      useTransition,
    });
  }

  // The domains are those of any chart scale, because `scalesFitConfig` checks scales that another mark may have set.
  protected getMarkScales(
    scales: XyChartScales
  ): XyMarkScales<DataValue | null | undefined, DataValue | null | undefined> {
    return scales;
  }

  /**
   * Whether the chart's scales could have been made from this config. They may not be if two
   *  primary marks share a chart and both configs change: the first mark updates the scales
   *  before the second has its new config.
   */
  protected scalesFitConfig(): boolean {
    return (
      scaleFitsPosition(this.scales.x, this.config.x) &&
      scaleFitsPosition(this.scales.y, this.config.y)
    );
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.setArea();
    this.drawAreas(transitionDuration);
    this.updateStackedAreaElements();
    this.drawnFrom = { config: this.config, scales: this.scales };
    this.interactions.markDrawn();
  }

  setArea(): void {
    this.area = area<StackedAreaPoint<TCategoricalValue>>()
      .x((point) => this.getX(point))
      .y0((point) => requirePosition(this.scales.y, point[0], 'Stacked Area'))
      .y1((point) => requirePosition(this.scales.y, point[1], 'Stacked Area'))
      .curve(this.config.spec.curve);
  }

  drawAreas(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.areas = select(this.elRef.nativeElement)
      .selectAll<SVGPathElement, StackedAreaDatum<TCategoricalValue>>(
        `.${this.class.area}`
      )
      .data<StackedAreaDatum<TCategoricalValue>>(this.config.series)
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', (series) =>
              `${this.class.area} ${this.getSeriesDatumClass(series)}`.trim()
            )
            .attr('fill', (_, i) =>
              this.config.color.scale(this.config.seriesCategories[i])
            )
            .attr('d', this.area),
        (update) =>
          update.call((update) =>
            update
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .transition(t as any)
              .attr('d', this.area)
              .attr('fill', (_, i) =>
                this.config.color.scale(this.config.seriesCategories[i])
              )
          ),
        (exit) => exit.remove()
      );
  }

  private getSeriesDatumClass(
    series: StackedAreaDatum<TCategoricalValue>
  ): string {
    const i = series.find((point) => point.i !== undefined)?.i;
    return i === undefined
      ? ''
      : this.config.spec.datumClass(this.config.spec.data[i], i);
  }

  /**
   * Returns the interaction for the datum at the x value that is closest to the pointer, in the
   *  area that has the pointer's y position at that x value. Returns null if there is none, or
   *  if the pointer is not on an area and inside the axes.
   */
  interactionAt(
    pointer: ChartPoint,
    target: Element | null
  ): StackedAreaInteraction<Datum, TCategoricalValue> | null {
    if (
      !target ||
      !this.isDrawn() ||
      !this.areas.nodes().some((area) => area === target) ||
      !this.isInChartArea(pointer)
    ) {
      return null;
    }
    const points = getRowPoints(this.config);
    // In data order, so that if two x values are equally close, the first in the data is chosen.
    const closest = least(
      sort(points, ({ index }) => index),
      ({ point }) => Math.abs(this.getX(point) - pointer.x)
    );
    if (!closest) return null;
    const hovered = getPointsAtSameX(points, closest).find(({ point }) => {
      const { bottom, top } = this.getSegment(point);
      return pointer.y >= top && pointer.y <= bottom;
    });
    return hovered ? this.getInteraction(hovered, points) : null;
  }

  interactionFor(
    index: number
  ): StackedAreaInteraction<Datum, TCategoricalValue> | null {
    if (!this.isDrawn()) return null;
    const points = getRowPoints(this.config);
    const point = points.find((other) => other.index === index);
    return point ? this.getInteraction(point, points) : null;
  }

  private getInteraction(
    rowPoint: StackedAreaRowPoint<TCategoricalValue>,
    points: readonly StackedAreaRowPoint<TCategoricalValue>[]
  ): StackedAreaInteraction<Datum, TCategoricalValue> {
    const { index, point, seriesIndex } = rowPoint;
    const { bottom, top } = this.getSegment(point);
    const anchor: ChartPoint = { x: this.getX(point), y: top };
    return {
      ...getStackedAreaInteractionDatum(this.config, index),
      anchor,
      bounds: { ...anchor, height: bottom - top, width: 0 },
      config: this.config,
      element: this.areas.nodes()[seriesIndex],
      group: getPointsAtSameX(points, rowPoint).map((other) =>
        getStackedAreaInteractionDatum(this.config, other.index)
      ),
    };
  }

  /**
   * Whether the areas in the DOM were drawn from the current config and scales. They are not
   *  before the first draw, or if the chart's scales do not fit the config.
   */
  private isDrawn(): boolean {
    return (
      this.drawnFrom !== undefined &&
      this.drawnFrom.config === this.config &&
      this.drawnFrom.scales === this.scales
    );
  }

  private isInChartArea({ x, y }: ChartPoint): boolean {
    const { ranges } = this;
    return (
      x > ranges.x[0] && x < ranges.x[1] && y > ranges.y[1] && y < ranges.y[0]
    );
  }

  private getX(point: StackedAreaPoint<TCategoricalValue>): number {
    return requirePosition(this.scales.x, point.data[0], 'Stacked Area');
  }

  /** Returns the y positions between which an area is drawn at a point. */
  private getSegment(point: StackedAreaPoint<TCategoricalValue>): {
    bottom: number;
    top: number;
  } {
    const start = requirePosition(this.scales.y, point[0], 'Stacked Area');
    const end = requirePosition(this.scales.y, point[1], 'Stacked Area');
    // A negative value is stacked downward, from its start to an end below it.
    return { bottom: Math.max(start, end), top: Math.min(start, end) };
  }

  getTooltipData(
    closestXIndicies: number[],
    categoryYMin: number | undefined,
    categoryYMax: number | undefined,
    categoryIndex: number | undefined
  ): {
    anchor: {
      x: number;
      yAreaBottom: number | undefined;
      yAreaTop: number | undefined;
      yChartBottom: number;
      yChartTop: number;
    };
    data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[];
    hoveredAreaDatum:
      StackedAreaTooltipDatum<Datum, TCategoricalValue> | undefined;
    origin: SVGGraphicsElement;
  } {
    const data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[] =
      closestXIndicies.map((i) => {
        const datum = this.config.spec.data[i];
        const category = this.config.color.values[i];
        return {
          datum: datum,
          values: {
            x: formatPositionValue(this.config.spec.x, datum, i),
            y: formatPositionValue(this.config.spec.y, datum, i),
            color: category,
          },
          color: this.config.color.scale(category),
        };
      });
    // categoryIndex counts the areas at the closest x value in series order, not in data order.
    const hoveredDatumIndex =
      categoryIndex === undefined
        ? undefined
        : this.config.series
            .flat()
            .map(({ i }) => i)
            .filter((i) => i !== undefined && closestXIndicies.includes(i))[
            categoryIndex
          ];
    const hoveredAreaDatum =
      hoveredDatumIndex === undefined
        ? undefined
        : data[closestXIndicies.indexOf(hoveredDatumIndex)];
    this.sortTooltipDataByCategoricalSortOrder(data);

    return {
      data,
      anchor: {
        x: requirePosition(
          this.scales.x,
          this.config.x.values[closestXIndicies[0]],
          'Stacked Area'
        ),
        yAreaTop: categoryYMin,
        yAreaBottom: categoryYMax,
        yChartTop: this.scales.y.range()[1],
        yChartBottom: this.scales.y.range()[0],
      },
      hoveredAreaDatum,
      origin: requireLayoutValue(this.layout.svgElement(), 'SVG element'),
    };
  }

  private sortTooltipDataByCategoricalSortOrder(
    data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[]
  ) {
    const { categoricalOrder } = this.config.spec;
    if (categoricalOrder) {
      data.sort((a, b) => {
        return (
          categoricalOrder.indexOf(a.values.color) -
          categoricalOrder.indexOf(b.values.color)
        );
      });
    }
  }

  updateStackedAreaElements(): void {
    this.stackedAreas.next(this.areas);
  }
}
