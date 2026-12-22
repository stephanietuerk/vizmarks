import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
} from '@angular/core';
import { select } from 'd3';
import { Selection } from 'd3-selection';
import { BehaviorSubject, filter } from 'rxjs';
import { requirePosition } from '../core/types/scale';
import { DataValue, NumberValue } from '../core/types/values';
import {
  formatPositionValue,
  scaleFitsPosition,
} from '../data-dimensions/chart-position';
import { getVisualValue } from '../data-dimensions/visual-value';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import { DotsConfig } from './config/dots-config';

/** The fill of a dot whose fill scale returns no color for its value. */
const NO_VALUE_FILL = 'gray';

export const DOTS = new InjectionToken<DotsComponent<unknown>>('DotsComponent');

export type DotGroupSelection = Selection<
  SVGGElement,
  DotDatum,
  SVGGElement,
  unknown
>;
export type DotSelection = Selection<
  SVGCircleElement,
  DotDatum,
  SVGGElement,
  DotDatum
>;
export type DotLabelSelection = Selection<
  SVGTextElement,
  DotDatum,
  SVGGElement,
  DotDatum
>;

export type DotDatum = {
  index: number;
  x: DataValue;
  y: DataValue;
  fill: string | NumberValue;
  radius: string | NumberValue;
};

export interface DotsTooltipDatum<Datum> {
  datum: Datum;
  values: {
    x: string;
    y: string;
    fill: string | NumberValue;
    radius: string | NumberValue;
  };
  color: string;
}

type DotsSvgElement = 'g' | 'dot';

@Component({
  selector: '[vic-primary-marks-dots]',
  template: '',
  styleUrl: './dots.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: DotsComponent },
    { provide: DOTS, useExisting: DotsComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
  },
})
export class DotsComponent<Datum> extends VicXyPrimaryMarks<
  Datum,
  DotsConfig<Datum>
> {
  dotGroups: DotGroupSelection;
  dots: BehaviorSubject<DotSelection> = new BehaviorSubject(null);
  dots$ = this.dots.asObservable().pipe(filter((s) => !!s));
  override scales: {
    fill: DotsConfig<Datum>['fill']['scale'];
    radius: DotsConfig<Datum>['radius']['scale'];
  } & XyMarkScales<DataValue, DataValue> = {
    fill: undefined,
    radius: undefined,
    x: undefined,
    y: undefined,
    kinds: undefined,
    useTransition: undefined,
  };
  private elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  get class(): Record<DotsSvgElement, string> {
    return {
      g: this.config.spec.marksClass + '-group',
      dot: this.config.spec.marksClass + '-dot',
    };
  }

  setChartScalesFromRanges(useTransition: boolean): void {
    const x = this.config.x.scaleForRange(this.ranges.x);
    const y = this.config.y.scaleForRange(this.ranges.y);
    this.scales.fill = this.config.fill.scale;
    this.scales.radius = this.config.radius.scale;
    this.chartScales.updateScales({
      x,
      y,
      kinds: { x: this.config.x.kind, y: this.config.y.kind },
      useTransition,
    });
  }

  /** Whether the chart's scales could have been made from this config. */
  protected scalesFitConfig(): boolean {
    return (
      scaleFitsPosition(this.scales.x, this.config.x) &&
      scaleFitsPosition(this.scales.y, this.config.y)
    );
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.drawDots(transitionDuration);
    this.updateDotElements();
  }

  drawDots(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      .duration(transitionDuration);

    this.dotGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, DotDatum>(`.${this.class.g}`)
      .data<DotDatum>(
        this.config.valueIndices.map((i) => this.getDotDatumFromIndex(i))
      )
      .join(
        (enter) =>
          enter
            .append('g')
            .attr('class', (d) =>
              `${this.class.g} ${this.config.spec.datumClass(this.config.spec.data[d.index], d.index)}`.trim()
            )
            .style('mix-blend-mode', this.config.spec.mixBlendMode)
            .attr('transform', (d) => this.getDotTransform(d)),
        (update) =>
          update
            .style('mix-blend-mode', this.config.spec.mixBlendMode)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('transform', (d) => this.getDotTransform(d)),
        (exit) => exit.remove()
      );

    this.dotGroups
      .selectAll<SVGCircleElement, DotDatum>(`.${this.class.dot}`)
      .data<DotDatum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('class', this.class.dot)
            .attr('r', (d) => this.getDotRadius(d))
            .attr('fill', (d) => this.getDotFill(d))
            .attr('fill-opacity', this.config.spec.opacity)
            .attr(
              'stroke',
              this.config.spec.stroke ? this.config.spec.stroke.color : 'none'
            )
            .attr(
              'stroke-dasharray',
              this.config.spec.stroke ? this.config.spec.stroke.dasharray : null
            )
            .attr(
              'stroke-linecap',
              this.config.spec.stroke ? this.config.spec.stroke.linecap : null
            )
            .attr(
              'stroke-linejoin',
              this.config.spec.stroke ? this.config.spec.stroke.linejoin : null
            )
            .attr(
              'stroke-opacity',
              this.config.spec.stroke ? this.config.spec.stroke.opacity : null
            )
            .attr(
              'stroke-width',
              this.config.spec.stroke ? this.config.spec.stroke.width : null
            ),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('r', (d) => this.getDotRadius(d))
            .attr('fill', (d) => this.getDotFill(d))
            .attr(
              'stroke',
              this.config.spec.stroke ? this.config.spec.stroke.color : 'none'
            )
            .attr(
              'stroke-dasharray',
              this.config.spec.stroke ? this.config.spec.stroke.dasharray : null
            )
            .attr(
              'stroke-linecap',
              this.config.spec.stroke ? this.config.spec.stroke.linecap : null
            )
            .attr(
              'stroke-linejoin',
              this.config.spec.stroke ? this.config.spec.stroke.linejoin : null
            )
            .attr(
              'stroke-opacity',
              this.config.spec.stroke ? this.config.spec.stroke.opacity : null
            )
            .attr(
              'stroke-width',
              this.config.spec.stroke ? this.config.spec.stroke.width : null
            ),
        (exit) => exit.remove()
      );
  }

  getDotDatumFromIndex(index: number): DotDatum {
    return {
      index,
      x: this.config.x.values[index],
      y: this.config.y.values[index],
      fill: this.config.fill.values[index],
      radius: this.config.radius.values[index],
    };
  }

  getDotTransform(d: DotDatum): string {
    const x = requirePosition(this.scales.x, d.x, 'Dots');
    const y = requirePosition(this.scales.y, d.y, 'Dots');
    return `translate(${x}, ${y})`;
  }

  getDotFill(d: DotDatum): string {
    return getVisualValue(this.config.fill, d.index) ?? NO_VALUE_FILL;
  }

  getDotRadius(d: DotDatum): number {
    return getVisualValue(this.config.radius, d.index) ?? 0;
  }

  updateDotElements(): void {
    const dots = select(this.elRef.nativeElement).selectAll<
      SVGCircleElement,
      DotDatum
    >(`.${this.class.dot}`);
    this.dots.next(dots);
  }

  getTooltipData(dotDatum: DotDatum): DotsTooltipDatum<Datum> {
    const { index } = dotDatum;
    const { spec } = this.config;
    const datum = spec.data[index];
    return {
      datum,
      values: {
        fill: this.config.fill.values[index],
        radius: this.config.radius.values[index],
        x: formatPositionValue(spec.x, datum, index),
        y: formatPositionValue(spec.y, datum, index),
      },
      color: this.getDotFill(dotDatum),
    };
  }
}
