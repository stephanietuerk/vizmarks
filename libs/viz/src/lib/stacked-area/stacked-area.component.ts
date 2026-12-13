import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
} from '@angular/core';
import { area, select, Selection, Transition } from 'd3';
import { BehaviorSubject, filter } from 'rxjs';
import { ContinuousValue, DataValue } from '../core/types/values';
import { ValueUtilities } from '../core/utilities/values';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  StackedAreaConfig,
  StackedAreaDatum,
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

export type StackedAreaSelection<CategoricalDomain> = Selection<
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
    '[class]': 'config.marksClass',
    '[style.mix-blend-mode]': 'config.mixBlendMode',
  },
})
export class StackedAreaComponent<
  Datum,
  TCategoricalValue extends DataValue,
> extends VicXyPrimaryMarks<
  Datum,
  StackedAreaConfig<Datum, TCategoricalValue>
> {
  area;
  areas;
  stackedAreas: BehaviorSubject<StackedAreaSelection<TCategoricalValue>> =
    new BehaviorSubject(null);
  stackedAreas$ = this.stackedAreas.asObservable().pipe(filter((s) => !!s));
  override scales: {
    color: ReturnType<
      StackedAreaConfig<Datum, TCategoricalValue>['color']['getScale']
    >;
  } & XyMarkScales<ContinuousValue, number> = {
    x: undefined,
    y: undefined,
    color: undefined,
    useTransition: undefined,
  };
  protected elRef = inject<ElementRef<SVGSVGElement>>(ElementRef);

  get class(): Record<StackedAreaSvgElements, string> {
    return {
      area: this.config.marksClass + '-area',
    };
  }

  setChartScalesFromRanges(useTransition: boolean): void {
    const x = this.config.x.getScaleFromRange(this.ranges.x);
    const y = this.config.y.getScaleFromRange(this.ranges.y);
    this.scales.color = this.config.color.getScale();
    this.chartScales.updateScales({
      x,
      y,
      useTransition,
    });
  }

  // Placeholder, so a draw is never skipped. Replaced with a check of the x and y scales when
  //  stacked area gets a resolved config (PR 3 of the config rollout).
  protected scalesFitConfig(): boolean {
    return true;
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.setArea();
    this.drawAreas(transitionDuration);
    this.updateStackedAreaElements();
  }

  setArea(): void {
    this.area = area()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .x(({ data }: any) => this.scales.x(data[0]))
      .y0(([y1]) => this.scales.y(y1))
      .y1(([, y2]) => this.scales.y(y2))
      .curve(this.config.curve);
  }

  drawAreas(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.areas = select(this.elRef.nativeElement)
      .selectAll(`.${this.class.area}`)
      .data(this.config.series)
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', (series) =>
              `${this.class.area} ${this.getSeriesDatumClass(series)}`.trim()
            )
            // .property('key', ([{ i }]) => this.config.color.values[i])
            .attr('fill', (_, i) =>
              this.scales.color(this.config.seriesCategories[i])
            )
            .attr('d', this.area),
        (update) =>
          update.call((update) =>
            update
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .transition(t as any)
              .attr('d', this.area)
              .attr('fill', (_, i) =>
                this.scales.color(this.config.seriesCategories[i])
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
      : this.config.datumClass(this.config.data[i], i);
  }

  getTooltipData(
    closestXIndicies: number[],
    categoryYMin: number,
    categoryYMax: number,
    categoryIndex: number
  ): {
    anchor: StackedAreaInteractionAnchor;
    data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[];
    hoveredAreaDatum: StackedAreaTooltipDatum<Datum, TCategoricalValue>;
    origin: SVGGraphicsElement;
  } {
    const data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[] =
      closestXIndicies.map((i) => {
        const datum = this.config.data[i];
        return {
          datum: datum,
          values: {
            x: this.getXyDimensionValue(datum, 'x'),
            y: this.getXyDimensionValue(datum, 'y'),
            color: this.config.color.valueAccessor(datum),
          },
          color: this.scales.color(this.config.color.valueAccessor(datum)),
        };
      });
    // categoryIndex counts the areas at the closest x value in series order, not in data order.
    const hoveredDatumIndex = this.config.series
      .flat()
      .filter(({ i }) => closestXIndicies.includes(i))[categoryIndex]?.i;
    const hoveredAreaDatum = data[closestXIndicies.indexOf(hoveredDatumIndex)];
    this.sortTooltipDataByCategoricalSortOrder(data);

    return {
      data,
      anchor: {
        x: this.scales.x(this.config.x.values[closestXIndicies[0]]),
        yAreaTop: categoryYMin,
        yAreaBottom: categoryYMax,
        yChartTop: this.scales.y.range()[1],
        yChartBottom: this.scales.y.range()[0],
      },
      hoveredAreaDatum,
      origin: this.layout.svgElement(),
    };
  }

  private getXyDimensionValue(datum: Datum, dimension: 'x' | 'y'): string {
    return this.config[dimension].formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config[dimension].formatFunction
        )
      : ValueUtilities.d3Format(
          this.config[dimension].valueAccessor(datum),
          this.config[dimension].formatSpecifier
        );
  }

  private sortTooltipDataByCategoricalSortOrder(
    data: StackedAreaTooltipDatum<Datum, TCategoricalValue>[]
  ) {
    if (this.config.categoricalOrder) {
      data.sort((a, b) => {
        return (
          this.config.categoricalOrder.indexOf(a.values.color) -
          this.config.categoricalOrder.indexOf(b.values.color)
        );
      });
    }
  }

  updateStackedAreaElements(): void {
    this.stackedAreas.next(this.areas);
  }
}
