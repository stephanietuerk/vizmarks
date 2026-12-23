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
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import { scaleFitsPosition } from '../data-dimensions/chart-position';
import { connectInteractiveMarks } from '../interaction/connect-interactive-marks';
import { ExternalActionFor } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { InteractiveMarks } from '../interaction/interactive-marks';
import { ChartPoint } from '../interaction/mark-record';
import {
  getGroup,
  UngroupedMarkRecord,
} from '../interaction/mark-record-parts';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarksScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  StackedAreaConfig,
  StackedAreaDatum,
  StackedAreaPoint,
} from './config/stacked-area-config';
import {
  getPointsAtSameX,
  getRowPoints,
  getStackedAreaSliceDescription,
  StackedAreaSliceRecord,
  StackedAreaRowPoint,
} from './stacked-area-slice-record';

// Ideally we would be able to use generic T with the component, but Angular doesn't yet support this, so we use unknown instead
// https://github.com/angular/angular/issues/46815, https://github.com/angular/angular/pull/47461
export const STACKED_AREA = new InjectionToken<
  StackedAreaComponent<unknown, DataValue>
>('StackedAreaComponent');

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
    XyMarksScales<DataValue | null | undefined, DataValue | null | undefined>
  >
  implements InteractiveMarks<StackedAreaSliceRecord<Datum, TCategoricalValue>>
{
  /** What happens to the areas while a slice of one of them is hovered or pinned. */
  readonly actions = input<
    readonly MarkAction<
      StackedAreaSliceRecord<Datum, TCategoricalValue>,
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
  private readonly connection = connectInteractiveMarks<
    StackedAreaSliceRecord<Datum, TCategoricalValue>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the record of the hovered slice, which is that of the area under the pointer at the
   *  closest x value, or null when no slice is hovered. Emits again for the same slice if the areas
   *  are drawn while it is hovered.
   */
  readonly hoveredMarkChange: OutputRef<StackedAreaSliceRecord<
    Datum,
    TCategoricalValue
  > | null> = outputFromObservable(this.connection.hoveredMarkChange$);
  /**
   * Emits the record of the pinned slice, or null when no slice of these areas is pinned.
   *  Emits again for the same slice if the areas are drawn while it is pinned.
   */
  readonly pinnedMarkChange: OutputRef<StackedAreaSliceRecord<
    Datum,
    TCategoricalValue
  > | null> = outputFromObservable(this.connection.pinnedMarkChange$);
  area: Area<StackedAreaPoint<TCategoricalValue>>;
  areas: StackedAreaSelection<TCategoricalValue>;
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

  // The domains are those of any chart scale, because `scalesFitConfig` checks scales that another marks component may have set.
  protected getMarksScales(
    scales: XyChartScales
  ): XyMarksScales<DataValue | null | undefined, DataValue | null | undefined> {
    return scales;
  }

  /**
   * Whether the chart's scales could have been made from this config. They may not be if two
   *  primary marks components share a chart and both configs change: the first component
   *  updates the scales before the second has its new config.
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
    this.drawnFrom = { config: this.config, scales: this.scales };
    this.connection.marksDrawn();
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
   * Returns the record of the slice at the x value that is closest to the pointer, in the area
   *  that has the pointer's y position at that x value. Returns null if there is none, or
   *  if the pointer is not on an area and inside the axes.
   */
  markRecordAt(
    pointer: ChartPoint,
    target: Element | null
  ): StackedAreaSliceRecord<Datum, TCategoricalValue> | null {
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
    const hoveredMark = getPointsAtSameX(points, closest).find(({ point }) => {
      const { bottom, top } = this.getSegment(point);
      return pointer.y >= top && pointer.y <= bottom;
    });
    return hoveredMark ? this.getMarkRecord(hoveredMark, points) : null;
  }

  markRecordFor(
    index: number
  ): StackedAreaSliceRecord<Datum, TCategoricalValue> | null {
    if (!this.isDrawn()) return null;
    const points = getRowPoints(this.config);
    const point = points.find((other) => other.index === index);
    return point ? this.getMarkRecord(point, points) : null;
  }

  private getMarkRecord(
    rowPoint: StackedAreaRowPoint<TCategoricalValue>,
    points: readonly StackedAreaRowPoint<TCategoricalValue>[]
  ): StackedAreaSliceRecord<Datum, TCategoricalValue> | null {
    const elements = this.areas.nodes();
    const group = getGroup<StackedAreaSliceRecord<Datum, TCategoricalValue>>(
      getPointsAtSameX(points, rowPoint).map((other) =>
        this.getUngroupedRecord(other, elements)
      )
    );
    return group.find((record) => record.index === rowPoint.index) ?? null;
  }

  private getUngroupedRecord(
    { index, point, seriesIndex }: StackedAreaRowPoint<TCategoricalValue>,
    elements: readonly SVGPathElement[]
  ): UngroupedMarkRecord<StackedAreaSliceRecord<Datum, TCategoricalValue>> {
    const { bottom, top } = this.getSegment(point);
    const anchor: ChartPoint = { x: this.getX(point), y: top };
    return {
      ...getStackedAreaSliceDescription(this.config, index),
      anchor,
      bounds: { ...anchor, height: bottom - top, width: 0 },
      config: this.config,
      element: elements[seriesIndex],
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
}
