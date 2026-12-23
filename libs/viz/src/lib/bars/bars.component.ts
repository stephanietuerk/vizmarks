import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  ViewEncapsulation,
} from '@angular/core';
import { select, Transition } from 'd3';
import { Selection } from 'd3-selection';
import { BehaviorSubject, filter } from 'rxjs';
import {
  getBandwidth,
  PositionScale,
  requirePosition,
} from '../core/types/scale';
import { DataValue, NumberValue } from '../core/types/values';
import { ColorUtilities } from '../core/utilities/colors';
import { FillUtilities } from '../core/utilities/fill-utilities';
import { isNumber } from '../core/utilities/type-guards';
import { ValueUtilities } from '../core/utilities/values';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import { BandSlots, getBandSlots } from './band-slots';
import { BarsConfig } from './config/bars-config';

// Ideally we would be able to use generic T with the component, but Angular doesn't yet support this, so we use "unknown"
// https://github.com/angular/angular/issues/46815, https://github.com/angular/angular/pull/47461
export const BARS = new InjectionToken<BarsComponent<unknown, DataValue>>(
  'BarsComponent'
);

export type BarGroupSelection = Selection<
  SVGGElement,
  number,
  SVGSVGElement,
  unknown
>;
export type BarSelection = Selection<
  SVGRectElement,
  number,
  SVGGElement,
  number
>;
export type BarLabelSelection = Selection<
  SVGTextElement,
  number,
  SVGGElement,
  number
>;

export type BarDatum<T> = {
  index: number;
  quantitative: NumberValue;
  categorical: T;
  color: string;
};

export interface BarsTooltipDatum<Datum> {
  datum: Datum;
  color: string;
  values: {
    x: string;
    y: string;
    category: string;
  };
}

type BarsSvgElement = 'g' | 'bar' | 'label' | 'background';

@Component({
  selector: '[vic-primary-marks-bars]',
  template: '',
  styleUrls: ['./bars.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: BarsComponent },
    { provide: BARS, useExisting: BarsComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[style.mixBlendMode]': 'config.spec.mixBlendMode',
  },
})
export class BarsComponent<
  Datum,
  TCategoricalValue extends DataValue,
> extends VicXyPrimaryMarks<Datum, BarsConfig<Datum, TCategoricalValue>> {
  barGroups: BarGroupSelection;
  bars: BehaviorSubject<BarSelection> = new BehaviorSubject(null);
  bars$ = this.bars.asObservable().pipe(filter((s) => !!s));
  labels: BehaviorSubject<BarLabelSelection> = new BehaviorSubject(null);
  labels$ = this.labels.asObservable().pipe(filter((s) => !!s));
  override scales: XyMarkScales<
    TCategoricalValue | number,
    TCategoricalValue | number
  > = {
    x: undefined,
    y: undefined,
    kinds: undefined,
    useTransition: undefined,
  };
  /** Set at the start of every draw, because it depends on the bandwidth of the categorical scale. */
  bandSlots: BandSlots;
  public elRef = inject(ElementRef<SVGGElement>);

  get class(): Record<BarsSvgElement, string> {
    return {
      g: this.config.spec.marksClass + '-group',
      bar: this.config.spec.marksClass + '-bar',
      label: this.config.spec.marksClass + '-label',
      background: this.config.spec.marksClass + '-background',
    };
  }

  protected get categoricalScale(): PositionScale<TCategoricalValue> {
    return this.scales[
      this.config.dimensions.categorical
    ] as PositionScale<TCategoricalValue>;
  }

  protected get quantitativeScale(): PositionScale<number> {
    return this.scales[
      this.config.dimensions.quantitative
    ] as PositionScale<number>;
  }

  setChartScalesFromRanges(useTransition: boolean): void {
    const xDimension = this.config[this.config.dimensions.x];
    const yDimension = this.config[this.config.dimensions.y];
    this.chartScales.updateScales({
      x: xDimension.scaleForRange(this.ranges.x),
      y: yDimension.scaleForRange(this.ranges.y),
      kinds: { x: xDimension.kind, y: yDimension.kind },
      useTransition,
    });
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.bandSlots = getBandSlots(
      this.config.layout,
      getBandwidth(this.categoricalScale),
      this.config.dimensions.isHorizontal
    );
    this.drawBars(transitionDuration);
    if (this.config.spec.backgrounds) {
      this.drawBackgrounds(transitionDuration);
    }
    if (this.config.spec.labels) {
      this.drawLabels(transitionDuration);
    }
    this.updateBarElements();
  }

  /** Whether the categorical scale is a band or point scale with a position for every bar. */
  protected scalesFitConfig(): boolean {
    const { categorical, valueIndices } = this.config;
    return (
      this.categoricalScale.bandwidth !== undefined &&
      valueIndices.every(
        (i) => this.categoricalScale(categorical.values[i]) !== undefined
      )
    );
  }

  drawBars(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.barGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, number>(`.${this.class.g}`)
      .data<number>(this.config.valueIndices, this.config.barKey)
      .join(
        (enter) =>
          enter
            .append('g')
            .attr('class', (i) =>
              `${this.class.g} ${this.config.spec.datumClass(this.config.spec.data[i], i)}`.trim()
            )
            .attr('transform', (i) =>
              this.getBarGroupTransform(this.getBarDatumFromIndex(i))
            ),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('transform', (i) =>
              this.getBarGroupTransform(this.getBarDatumFromIndex(i))
            ),
        (exit) => exit.remove()
      );

    this.barGroups
      .selectAll<SVGRectElement, BarDatum<TCategoricalValue>>(
        `.${this.class.bar}`
      )
      .data<BarDatum<TCategoricalValue>>((i) => [this.getBarDatumFromIndex(i)])
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', this.class.bar)
            .property('key', (d) => d.categorical)
            .attr('width', (d) => this.getBarWidth(d))
            .attr('height', (d) => this.getBarHeight(d))
            .attr('fill', (d) => this.getBarFill(d)),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('width', (d) => this.getBarWidth(d))
            .attr('height', (d) => this.getBarHeight(d))
            .attr('fill', (d) => this.getBarFill(d)),
        (exit) => exit.remove()
      );
  }

  drawBackgrounds(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.barGroups
      .selectAll<SVGRectElement, number>(`.${this.class.background}`)
      .data<BarDatum<TCategoricalValue>>((i) => [this.getBarDatumFromIndex(i)])
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', this.class.background)
            .attr('fill', this.config.spec.backgrounds.color)
            .attr('transform', (d) => this.getBackgroundTransform(d))
            .attr('width', this.getBackgroundWidth())
            .attr('height', this.getBackgroundBarHeight()),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('transform', (d) => this.getBackgroundTransform(d))
            .attr('width', this.getBackgroundWidth())
            .attr('height', this.getBackgroundBarHeight()),
        (exit) => exit.remove()
      )
      .lower();
  }

  getBarGroupColorClass(i: number): string {
    return this.config.color.domain.length > 1
      ? ValueUtilities.formatForHtmlAttribute(this.config.color.values[i])
      : '';
  }

  getBarDatumFromIndex(i: number): BarDatum<TCategoricalValue> {
    return {
      index: i,
      quantitative: this.config.quantitative.values[i],
      categorical: this.config.categorical.values[i],
      color: this.config.color.values[i],
    };
  }

  getBarGroupTransform(datum: BarDatum<TCategoricalValue>): string {
    const x = this.getBarX(datum);
    const y = this.getBarY(datum);
    return `translate(${x},${y})`;
  }

  getBarFill(datum: BarDatum<TCategoricalValue>): string {
    return this.config.spec.customFills
      ? this.getBarPattern(datum)
      : this.getBarColor(datum);
  }

  drawLabels(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.barGroups
      .selectAll<SVGTextElement, BarDatum<TCategoricalValue>>(
        `.${this.class.label}`
      )
      .data<BarDatum<TCategoricalValue>>((i: number) => [
        {
          index: i,
          quantitative: this.config.quantitative.values[i],
          categorical: this.config.categorical.values[i],
          color: this.config.color.values[i],
        },
      ])
      .join(
        (enter) =>
          enter
            .append<SVGTextElement>('text')
            .attr('class', this.class.label)
            .style('display', this.config.spec.labels.display ? null : 'none')
            .text((d) => this.getLabelText(d))
            .call((selection) => {
              selection.each((d, i, nodes) => {
                const bbox = nodes[i].getBBox();
                select<SVGTextElement, BarDatum<TCategoricalValue>>(nodes[i])
                  .style('fill', (d) => this.getLabelColor(d, bbox))
                  .attr('text-anchor', (d) => this.getLabelTextAnchor(d, bbox))
                  .attr('dominant-baseline', (d) =>
                    this.getLabelDominantBaseline(d, bbox)
                  )
                  .attr('x', this.getLabelX(d, bbox))
                  .attr('y', this.getLabelY(d, bbox));
              });
            }),
        (update) =>
          update
            .text((d) => this.getLabelText(d))
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .call((selection) => {
              selection.each((d, i, nodes) => {
                const bbox = nodes[i].getBBox();
                select<SVGTextElement, BarDatum<TCategoricalValue>>(nodes[i])
                  .style('fill', (d) => this.getLabelColor(d, bbox))
                  .attr('text-anchor', (d) => this.getLabelTextAnchor(d, bbox))
                  .attr('dominant-baseline', (d) =>
                    this.getLabelDominantBaseline(d, bbox)
                  )
                  .attr('x', this.getLabelX(d, bbox))
                  .attr('y', this.getLabelY(d, bbox));
              });
            }),
        (exit) => exit.remove()
      );
  }

  getBarX(d: BarDatum<TCategoricalValue>): number {
    if (this.config.dimensions.x === 'categorical') {
      return this.getBarXCategorical(d);
    }
    return this.getBarXQuantitative(d);
  }

  getBarXCategorical(d: BarDatum<TCategoricalValue>): number {
    return this.getBarCategoricalPosition(d);
  }

  getBarXQuantitative(d: BarDatum<TCategoricalValue>): number {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      const origin = this.getBarQuantitativeOrigin();
      return requirePosition(this.quantitativeScale, origin, 'Bars');
    } else if (d.quantitative < 0) {
      return requirePosition(this.quantitativeScale, d.quantitative, 'Bars');
    }
    const origin = this.getBarQuantitativeOrigin();
    return requirePosition(this.quantitativeScale, origin, 'Bars');
  }

  getBarY(d: BarDatum<TCategoricalValue>): number {
    if (this.config.dimensions.y === 'categorical') {
      return this.getBarYCategorical(d);
    }
    return this.getBarYQuantitative(d);
  }

  getBarYCategorical(d: BarDatum<TCategoricalValue>): number {
    return this.getBarCategoricalPosition(d);
  }

  private getBarCategoricalPosition(d: BarDatum<TCategoricalValue>): number {
    return (
      requirePosition(this.categoricalScale, d.categorical, 'Bars') +
      this.bandSlots.offset(d.color)
    );
  }

  getBarYQuantitative(d: BarDatum<TCategoricalValue>): number {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      const origin = this.getBarQuantitativeOrigin();
      return requirePosition(this.quantitativeScale, origin, 'Bars');
    } else if (d.quantitative < 0) {
      if (this.config.quantitative.domainIncludesZero) {
        return requirePosition(this.quantitativeScale, 0, 'Bars');
      }
      return requirePosition(
        this.quantitativeScale,
        this.getQuantitativeDomainFromScale()[1],
        'Bars'
      );
    }
    return requirePosition(this.quantitativeScale, d.quantitative, 'Bars');
  }

  getQuantitativeDomainFromScale(): number[] {
    return this.quantitativeScale.domain();
  }

  getBarWidth(d: BarDatum<TCategoricalValue>): number {
    if (this.config.dimensions.quantitativeDimension === 'width') {
      return this.getBarDimensionQuantitative(d, 'x');
    }
    return this.getBarWidthCategorical();
  }

  getBarWidthCategorical(): number {
    return this.bandSlots.size;
  }

  getBarHeight(d: BarDatum<TCategoricalValue>): number {
    if (this.config.dimensions.quantitativeDimension === 'height') {
      return this.getBarDimensionQuantitative(d, 'y');
    }
    return this.getBarHeightCategorical();
  }

  getBarHeightCategorical(): number {
    return this.bandSlots.size;
  }

  getBackgroundTransform(d: BarDatum<TCategoricalValue>): string | null {
    if (this.config.dimensions.quantitativeDimension === 'width') {
      const range = this.quantitativeScale.range();
      return `translate(${range[0] - this.getBarX(d)},0)`;
    }
    const range = this.quantitativeScale.range();
    return `translate(0,${range[1] - this.getBarY(d)})`;
  }

  getBackgroundWidth(): number {
    if (this.config.dimensions.quantitativeDimension === 'width') {
      const range = this.quantitativeScale.range();
      return range[1] - range[0];
    }
    return this.getBarWidthCategorical();
  }

  getBackgroundBarHeight(): number {
    if (this.config.dimensions.quantitativeDimension === 'height') {
      const range = this.quantitativeScale.range();
      return range[0] - range[1];
    } else {
      return this.getBarHeightCategorical();
    }
  }

  getBarDimensionQuantitative(
    d: BarDatum<TCategoricalValue>,
    dimension: 'x' | 'y'
  ): number {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      return 0;
    }
    const origin = this.getBarQuantitativeOrigin();
    return Math.abs(
      requirePosition(this.scales[dimension], d.quantitative, 'Bars') -
        requirePosition(this.scales[dimension], origin, 'Bars')
    );
  }

  getBarQuantitativeOrigin(): number {
    if (this.config.quantitative.domainIncludesZero) {
      return 0;
    }
    const domain = this.getQuantitativeDomainFromScale();
    return this.config.hasNegativeValues ? domain[1] : domain[0];
  }

  getBarPattern(d: BarDatum<TCategoricalValue>): string {
    const color = this.getBarColor(d);
    return FillUtilities.getFill(
      this.config.spec.data[d.index],
      color,
      this.config.spec.customFills
    );
  }

  getBarColor(d: BarDatum<TCategoricalValue>): string {
    return this.config.color.scale(d.color);
  }

  getLabelText(d: BarDatum<TCategoricalValue>): string {
    const datum = this.config.spec.data[d.index];
    if (!isNumber(d.quantitative)) {
      return this.config.spec.labels.noValueFunction(datum);
    }
    return this.config.spec.quantitative.formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config.spec.quantitative.formatFunction
        )
      : ValueUtilities.d3Format(
          d.quantitative,
          this.config.spec.quantitative.formatSpecifier
        );
  }

  getLabelTextAnchor(
    d: BarDatum<TCategoricalValue>,
    labelBbox: DOMRect
  ): 'start' | 'middle' | 'end' {
    if (this.config.dimensions.isVertical) {
      return 'middle';
    }
    return this.alignTextInPositiveDirection(d, labelBbox) ? 'start' : 'end';
  }

  getLabelDominantBaseline(
    d: BarDatum<TCategoricalValue>,
    labelBbox: DOMRect
  ): 'text-after-edge' | 'text-before-edge' | 'central' {
    if (this.config.dimensions.isHorizontal) {
      return 'central';
    }
    return this.alignTextInPositiveDirection(d, labelBbox)
      ? 'text-after-edge'
      : 'text-before-edge';
  }

  alignTextInPositiveDirection(
    d: BarDatum<TCategoricalValue>,
    labelBbox: DOMRect
  ): boolean {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      return this.positionZeroOrNonNumericValueLabelInPositiveDirection();
    }
    const placeLabelOutsideBar = this.labelFitsOutsideBar(d, labelBbox);
    const isPositiveValue = d.quantitative > 0;
    return placeLabelOutsideBar ? isPositiveValue : !isPositiveValue;
  }

  getLabelColor(d: BarDatum<TCategoricalValue>, labelBbox: DOMRect): string {
    if (
      this.isZeroOrNonNumeric(d.quantitative) ||
      this.labelFitsOutsideBar(d, labelBbox)
    ) {
      if (this.config.spec.backgrounds) {
        // try to use the default label color if it has enough contrast
        if (
          ColorUtilities.getContrastRatio(
            this.config.spec.labels.color.default,
            this.config.spec.backgrounds.color
          ) >= 4.5
        ) {
          return this.config.spec.labels.color.default;
        }
        // if it doesn't, user the color with the higher contrast against the background
        return ColorUtilities.getHigherContrastColorForBackground(
          this.config.spec.backgrounds.color,
          this.config.spec.labels.color.default,
          this.config.spec.labels.color.withinBarAlternative
        );
      }
      return this.config.spec.labels.color.default;
    }
    const barColor = this.getBarColor(d);
    return ColorUtilities.getHigherContrastColorForBackground(
      barColor,
      this.config.spec.labels.color.default,
      this.config.spec.labels.color.withinBarAlternative
    );
  }

  labelFitsOutsideBar(
    d: BarDatum<TCategoricalValue>,
    labelBbox: DOMRect
  ): boolean {
    const isPositiveValue = d.quantitative > 0;
    // This approach assumes that the bar labels do not wrap.
    const distanceToChartEdge = this.getBarToChartEdgeDistance(
      isPositiveValue,
      this.ranges[this.config.dimensions.quantitative],
      requirePosition(this.quantitativeScale, d.quantitative, 'Bars')
    );

    if (this.config.dimensions.isHorizontal) {
      return (
        distanceToChartEdge > labelBbox.width + this.config.spec.labels.offset
      );
    }
    return (
      distanceToChartEdge > labelBbox.height + this.config.spec.labels.offset
    );
  }

  getBarToChartEdgeDistance(
    isPositiveValue: boolean,
    range: [number, number],
    endOfBarPosition: number
  ): number {
    const [min, max] = range[0] < range[1] ? range : [range[1], range[0]];

    if (endOfBarPosition <= min || endOfBarPosition >= max) {
      return 0;
    }

    return isPositiveValue ? max - endOfBarPosition : endOfBarPosition - min;
  }

  getLabelDomRect(d: BarDatum<TCategoricalValue>): DOMRect {
    const selection = this.barGroups
      .selectAll<SVGTextElement, BarDatum<TCategoricalValue>>(
        `.${this.class.label}`
      )
      .filter((datum) => datum.index === d.index);
    return selection.node().getBoundingClientRect();
  }

  getLabelX(d: BarDatum<TCategoricalValue>, bbox: DOMRect): number {
    if (this.config.dimensions.x === 'categorical') {
      return this.getBarWidthCategorical() / 2;
    }
    return this.getLabelQuantitativeAxisPosition(d, bbox);
  }

  getLabelY(d: BarDatum<TCategoricalValue>, bbox: DOMRect): number {
    if (this.config.dimensions.y === 'categorical') {
      return this.getBarHeightCategorical() / 2;
    }
    return this.getLabelQuantitativeAxisPosition(d, bbox);
  }

  getLabelQuantitativeAxisPosition(
    d: BarDatum<TCategoricalValue>,
    bbox: DOMRect
  ): number {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      return this.getLabelPositionForZeroOrNonnumericValue();
    }
    return this.getLabelPositionForNumericValue(d, bbox);
  }

  getLabelPositionForZeroOrNonnumericValue(): number {
    const positionInPositiveDirection =
      this.positionZeroOrNonNumericValueLabelInPositiveDirection();
    return (positionInPositiveDirection &&
      this.config.dimensions.isHorizontal) ||
      (!positionInPositiveDirection && this.config.dimensions.isVertical)
      ? this.config.spec.labels.offset
      : -this.config.spec.labels.offset;
  }

  getLabelPositionForNumericValue(
    d: BarDatum<TCategoricalValue>,
    bbox: DOMRect
  ): number {
    const isPositiveValue = d.quantitative > 0;
    const origin = this.getLabelOrigin(d, isPositiveValue);
    const placeLabelOutsideBar = this.labelFitsOutsideBar(d, bbox);
    if (
      (this.config.dimensions.isVertical && placeLabelOutsideBar) ||
      (this.config.dimensions.isHorizontal && !placeLabelOutsideBar)
    ) {
      return isPositiveValue
        ? origin - this.config.spec.labels.offset
        : origin + this.config.spec.labels.offset;
    }
    return isPositiveValue
      ? origin + this.config.spec.labels.offset
      : origin - this.config.spec.labels.offset;
  }

  getLabelOrigin(
    d: BarDatum<TCategoricalValue>,
    isPositiveValue: boolean
  ): number {
    if (this.config.dimensions.isHorizontal) {
      return isPositiveValue ? this.getBarDimensionQuantitative(d, 'x') : 0;
    }
    return isPositiveValue ? 0 : this.getBarDimensionQuantitative(d, 'y');
  }

  positionZeroOrNonNumericValueLabelInPositiveDirection(): boolean {
    const quantitativeValues = this.config.quantitative.values;
    const someValuesArePositive = quantitativeValues.some((x) => x > 0);
    if (someValuesArePositive) {
      return true;
    }
    const domainMaxIsGreaterThanZero =
      this.getQuantitativeDomainFromScale()[1] > 0;
    const everyValueIsEitherZeroOrNonnumeric = quantitativeValues.every((x) =>
      this.isZeroOrNonNumeric(x)
    );
    return domainMaxIsGreaterThanZero && everyValueIsEitherZeroOrNonnumeric;
  }

  isZeroOrNonNumeric(value: unknown): boolean {
    return value === 0 || !isNumber(value);
  }

  updateBarElements(): void {
    const barEventElementsSelector = this.config.spec.backgrounds?.events
      ? `.${this.class.bar}, .${this.class.background}`
      : `.${this.class.bar}`;
    const bars = select(this.elRef.nativeElement).selectAll<
      SVGRectElement,
      number
    >(barEventElementsSelector);
    const labels = select(this.elRef.nativeElement).selectAll<
      SVGTextElement,
      number
    >(`.${this.class.label}`);
    this.bars.next(bars);
    this.labels.next(labels);
  }

  getTooltipData(datum: Datum): BarsTooltipDatum<Datum> {
    const categoricalValue = this.config.spec.categorical.formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config.spec.categorical.formatFunction
        )
      : this.config.spec.categorical
          .valueAccessor(datum, this.config.spec.data.indexOf(datum))
          .toString();
    const quantitativeValue = this.config.spec.quantitative.formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config.spec.quantitative.formatFunction
        )
      : ValueUtilities.d3Format(
          this.config.spec.quantitative.valueAccessor(datum),
          this.config.spec.quantitative.formatSpecifier
        );
    const category = this.config.spec.color.valueAccessor(datum);
    const tooltipData: BarsTooltipDatum<Datum> = {
      datum,
      color: this.config.color.scale(category),
      values: {
        x:
          this.config.dimensions.x === 'categorical'
            ? categoricalValue
            : quantitativeValue,
        y:
          this.config.dimensions.y === 'categorical'
            ? categoricalValue
            : quantitativeValue,
        category,
      },
    };
    return tooltipData;
  }

  getSourceDatumFromBarDatum(barDatum: BarDatum<TCategoricalValue>): Datum {
    return this.config.spec.data.find(
      (d, i) =>
        this.config.categorical.values[barDatum.index] ===
          this.config.spec.categorical.valueAccessor(d, i) &&
        this.config.quantitative.values[barDatum.index] ===
          this.config.spec.quantitative.valueAccessor(d)
    );
  }
}
