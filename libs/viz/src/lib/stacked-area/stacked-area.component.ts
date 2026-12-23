import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
} from '@angular/core';
import { Area, area, select, Selection, Transition } from 'd3';
import { BehaviorSubject, filter } from 'rxjs';
import { requireLayoutValue } from '../charts/chart/require-layout-value';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import {
  formatPositionValue,
  scaleFitsPosition,
} from '../data-dimensions/chart-position';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  StackedAreaConfig,
  StackedAreaDatum,
  StackedAreaPoint,
} from './config/stacked-area-config';
import { StackedAreaInteractionAnchor } from './events/stacked-area-interaction-output';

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
> extends VicXyPrimaryMarks<
  Datum,
  StackedAreaConfig<Datum, TCategoricalValue>,
  XyMarkScales<DataValue | null | undefined, DataValue | null | undefined>
> {
  area: Area<StackedAreaPoint<TCategoricalValue>>;
  areas: StackedAreaSelection<TCategoricalValue>;
  /** Null until the areas are first drawn. */
  stackedAreas =
    new BehaviorSubject<StackedAreaSelection<TCategoricalValue> | null>(null);
  stackedAreas$ = this.stackedAreas
    .asObservable()
    .pipe(filter((s) => s !== null));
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
  }

  setArea(): void {
    this.area = area<StackedAreaPoint<TCategoricalValue>>()
      .x((point) =>
        requirePosition(this.scales.x, point.data[0], 'Stacked Area')
      )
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

  getTooltipData(
    closestXIndicies: number[],
    categoryYMin: number | undefined,
    categoryYMax: number | undefined,
    categoryIndex: number | undefined
  ): {
    anchor: StackedAreaInteractionAnchor;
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
