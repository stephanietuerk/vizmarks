import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  OutputRef,
  ViewEncapsulation,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { select, Transition } from 'd3';
import { Selection } from 'd3-selection';
import { BehaviorSubject, filter } from 'rxjs';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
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
import { formatNumber } from '../data-dimensions/chart-position';
import { connectInteractiveMark } from '../interaction/connect-interactive-mark';
import { ExternalActionFor } from '../interaction/external-action';
import { InteractionAction } from '../interaction/interaction-action';
import { InteractiveMark } from '../interaction/interactive-mark';
import { ChartPoint, ChartRect } from '../interaction/mark-interaction';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import { BandSlots, getBandSlots } from './band-slots';
import { BarsInteraction, getBarsInteractionDatum } from './bars-interaction';
import { BarsConfig } from './config/bars-config';
import { BarsLabels } from './config/labels/bars-labels';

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
  ordinal: T;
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
  TOrdinalValue extends DataValue,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
>
  extends VicXyPrimaryMarks<
    Datum,
    BarsConfig<Datum, TOrdinalValue>,
    XyMarkScales<TOrdinalValue | NumberValue, TOrdinalValue | NumberValue>
  >
  implements InteractiveMark<BarsInteraction<Datum, TOrdinalValue>>
{
  /** What happens to the bars while one of them is hovered or pinned. */
  readonly actions = input<
    readonly InteractionAction<
      BarsInteraction<Datum, TOrdinalValue>,
      NoInfer<this>
    >[]
  >([]);
  /**
   * A piece of state from outside the chart that changes how the bars look, for example, which
   *  legend entry is hovered. `externalActions` say what it does. Null or undefined does nothing.
   */
  readonly external = input<TExternal | null | undefined>();
  /** What happens to the bars while `external` has a value. */
  readonly externalActions = input<
    readonly ExternalActionFor<TExternal, this>[]
  >([]);
  private readonly interactions = connectInteractiveMark<
    BarsInteraction<Datum, TOrdinalValue>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the interaction of the bar that the pointer is on, or null when it is on none of
   *  these bars. Emits again for the same bar if the bars are drawn while it is hovered.
   */
  readonly hoveredChange: OutputRef<BarsInteraction<
    Datum,
    TOrdinalValue
  > | null> = outputFromObservable(this.interactions.hoveredChange$);
  /**
   * Emits the interaction of the bar that is pinned, or null when none of these bars is.
   *  Emits again for the same bar if the bars are drawn while it is pinned.
   */
  readonly pinnedChange: OutputRef<BarsInteraction<
    Datum,
    TOrdinalValue
  > | null> = outputFromObservable(this.interactions.pinnedChange$);
  barGroups: BarGroupSelection;
  /** Null until the bars are first drawn. */
  bars = new BehaviorSubject<BarSelection | null>(null);
  bars$ = this.bars.asObservable().pipe(filter((s) => s !== null));
  /** Null until the bars are first drawn. */
  labels = new BehaviorSubject<BarLabelSelection | null>(null);
  labels$ = this.labels.asObservable().pipe(filter((s) => s !== null));
  /** Set at the start of every draw, because it depends on the bandwidth of the ordinal scale. */
  bandSlots: BandSlots;
  /** The config and scales of the last draw, which the bars in the DOM were made from. */
  private drawnFrom: Pick<this, 'config' | 'scales'> | undefined;
  public elRef = inject(ElementRef<SVGGElement>);

  get class(): Record<BarsSvgElement, string> {
    return {
      g: this.config.spec.marksClass + '-group',
      bar: this.config.spec.marksClass + '-bar',
      label: this.config.spec.marksClass + '-label',
      background: this.config.spec.marksClass + '-background',
    };
  }

  protected get ordinalScale(): PositionScale<TOrdinalValue> {
    return this.scales[
      this.config.dimensions.ordinal
    ] as PositionScale<TOrdinalValue>;
  }

  protected get quantitativeScale(): PositionScale<NumberValue> {
    return this.scales[
      this.config.dimensions.quantitative
    ] as PositionScale<NumberValue>;
  }

  protected getMarkScales(
    scales: XyChartScales
  ): XyMarkScales<TOrdinalValue | NumberValue, TOrdinalValue | NumberValue> {
    return scales;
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
      getBandwidth(this.ordinalScale),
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
    this.drawnFrom = { config: this.config, scales: this.scales };
    this.interactions.markDrawn();
  }

  /** Whether the ordinal scale is a band or point scale with a position for every bar. */
  protected scalesFitConfig(): boolean {
    const { ordinal, valueIndices } = this.config;
    return (
      this.ordinalScale.bandwidth !== undefined &&
      valueIndices.every(
        (i) => this.ordinalScale(ordinal.values[i]) !== undefined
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
      .selectAll<SVGRectElement, BarDatum<TOrdinalValue>>(`.${this.class.bar}`)
      .data<BarDatum<TOrdinalValue>>((i) => [this.getBarDatumFromIndex(i)])
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', this.class.bar)
            .property('key', (d) => d.ordinal)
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
    const { backgrounds } = this.config.spec;
    if (!backgrounds) {
      return;
    }
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.barGroups
      .selectAll<SVGRectElement, number>(`.${this.class.background}`)
      .data<BarDatum<TOrdinalValue>>((i) => [this.getBarDatumFromIndex(i)])
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', this.class.background)
            .attr('fill', backgrounds.color)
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

  getBarDatumFromIndex(i: number): BarDatum<TOrdinalValue> {
    return {
      index: i,
      quantitative: this.config.quantitative.values[i],
      ordinal: this.config.ordinal.values[i],
      color: this.config.color.values[i],
    };
  }

  getBarGroupTransform(datum: BarDatum<TOrdinalValue>): string {
    const x = this.getBarX(datum);
    const y = this.getBarY(datum);
    return `translate(${x},${y})`;
  }

  getBarFill(datum: BarDatum<TOrdinalValue>): string {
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
      .selectAll<SVGTextElement, BarDatum<TOrdinalValue>>(
        `.${this.class.label}`
      )
      .data<BarDatum<TOrdinalValue>>((i: number) => [
        {
          index: i,
          quantitative: this.config.quantitative.values[i],
          ordinal: this.config.ordinal.values[i],
          color: this.config.color.values[i],
        },
      ])
      .join(
        (enter) =>
          enter
            .append<SVGTextElement>('text')
            .attr('class', this.class.label)
            .style('display', () => (this.getLabels().display ? null : 'none'))
            .text((d) => this.getLabelText(d))
            .call((selection) => {
              selection.each((d, i, nodes) => {
                const bbox = nodes[i].getBBox();
                select<SVGTextElement, BarDatum<TOrdinalValue>>(nodes[i])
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
                select<SVGTextElement, BarDatum<TOrdinalValue>>(nodes[i])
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

  getBarX(d: BarDatum<TOrdinalValue>): number {
    if (this.config.dimensions.x === 'ordinal') {
      return this.getBarXOrdinal(d);
    }
    return this.getBarXQuantitative(d);
  }

  getBarXOrdinal(d: BarDatum<TOrdinalValue>): number {
    return this.getBarOrdinalPosition(d);
  }

  getBarXQuantitative(d: BarDatum<TOrdinalValue>): number {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      const origin = this.getBarQuantitativeOrigin();
      return requirePosition(this.quantitativeScale, origin, 'Bars');
    } else if (d.quantitative < 0) {
      return requirePosition(this.quantitativeScale, d.quantitative, 'Bars');
    }
    const origin = this.getBarQuantitativeOrigin();
    return requirePosition(this.quantitativeScale, origin, 'Bars');
  }

  getBarY(d: BarDatum<TOrdinalValue>): number {
    if (this.config.dimensions.y === 'ordinal') {
      return this.getBarYOrdinal(d);
    }
    return this.getBarYQuantitative(d);
  }

  getBarYOrdinal(d: BarDatum<TOrdinalValue>): number {
    return this.getBarOrdinalPosition(d);
  }

  private getBarOrdinalPosition(d: BarDatum<TOrdinalValue>): number {
    return (
      requirePosition(this.ordinalScale, d.ordinal, 'Bars') +
      this.bandSlots.offset(d.color)
    );
  }

  getBarYQuantitative(d: BarDatum<TOrdinalValue>): number {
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
    return this.quantitativeScale.domain().filter(isNumber);
  }

  getBarWidth(d: BarDatum<TOrdinalValue>): number {
    if (this.config.dimensions.quantitativeDimension === 'width') {
      return this.getBarDimensionQuantitative(d, 'x');
    }
    return this.getBarWidthOrdinal();
  }

  getBarWidthOrdinal(): number {
    return this.bandSlots.size;
  }

  getBarHeight(d: BarDatum<TOrdinalValue>): number {
    if (this.config.dimensions.quantitativeDimension === 'height') {
      return this.getBarDimensionQuantitative(d, 'y');
    }
    return this.getBarHeightOrdinal();
  }

  getBarHeightOrdinal(): number {
    return this.bandSlots.size;
  }

  getBackgroundTransform(d: BarDatum<TOrdinalValue>): string | null {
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
    return this.getBarWidthOrdinal();
  }

  getBackgroundBarHeight(): number {
    if (this.config.dimensions.quantitativeDimension === 'height') {
      const range = this.quantitativeScale.range();
      return range[0] - range[1];
    } else {
      return this.getBarHeightOrdinal();
    }
  }

  getBarDimensionQuantitative(
    d: BarDatum<TOrdinalValue>,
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

  getBarPattern(d: BarDatum<TOrdinalValue>): string {
    const color = this.getBarColor(d);
    return FillUtilities.getFill(
      this.config.spec.data[d.index],
      color,
      this.config.spec.customFills
    );
  }

  getBarColor(d: BarDatum<TOrdinalValue>): string {
    return this.config.color.scale(d.color);
  }

  /** Returns the labels of the config, or throws if it has none. */
  private getLabels(): BarsLabels<Datum> {
    const { labels } = this.config.spec;
    if (!labels) {
      throw new Error('Bars: the config has no labels.');
    }
    return labels;
  }

  getLabelText(d: BarDatum<TOrdinalValue>): string {
    const datum = this.config.spec.data[d.index];
    if (!isNumber(d.quantitative)) {
      return this.getLabels().noValueFunction(datum);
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
    d: BarDatum<TOrdinalValue>,
    labelBbox: DOMRect
  ): 'start' | 'middle' | 'end' {
    if (this.config.dimensions.isVertical) {
      return 'middle';
    }
    return this.alignTextInPositiveDirection(d, labelBbox) ? 'start' : 'end';
  }

  getLabelDominantBaseline(
    d: BarDatum<TOrdinalValue>,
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
    d: BarDatum<TOrdinalValue>,
    labelBbox: DOMRect
  ): boolean {
    if (this.isZeroOrNonNumeric(d.quantitative)) {
      return this.positionZeroOrNonNumericValueLabelInPositiveDirection();
    }
    const placeLabelOutsideBar = this.labelFitsOutsideBar(d, labelBbox);
    const isPositiveValue = d.quantitative > 0;
    return placeLabelOutsideBar ? isPositiveValue : !isPositiveValue;
  }

  getLabelColor(d: BarDatum<TOrdinalValue>, labelBbox: DOMRect): string {
    if (
      this.isZeroOrNonNumeric(d.quantitative) ||
      this.labelFitsOutsideBar(d, labelBbox)
    ) {
      if (this.config.spec.backgrounds) {
        // try to use the default label color if it has enough contrast
        if (
          ColorUtilities.getContrastRatio(
            this.getLabels().color.default,
            this.config.spec.backgrounds.color
          ) >= 4.5
        ) {
          return this.getLabels().color.default;
        }
        // if it doesn't, user the color with the higher contrast against the background
        return ColorUtilities.getHigherContrastColorForBackground(
          this.config.spec.backgrounds.color,
          this.getLabels().color.default,
          this.getLabels().color.withinBarAlternative
        );
      }
      return this.getLabels().color.default;
    }
    const barColor = this.getBarColor(d);
    return ColorUtilities.getHigherContrastColorForBackground(
      barColor,
      this.getLabels().color.default,
      this.getLabels().color.withinBarAlternative
    );
  }

  labelFitsOutsideBar(d: BarDatum<TOrdinalValue>, labelBbox: DOMRect): boolean {
    const isPositiveValue = this.isPositive(d.quantitative);
    // This approach assumes that the bar labels do not wrap.
    const distanceToChartEdge = this.getBarToChartEdgeDistance(
      isPositiveValue,
      this.ranges[this.config.dimensions.quantitative],
      requirePosition(this.quantitativeScale, d.quantitative, 'Bars')
    );

    if (this.config.dimensions.isHorizontal) {
      return distanceToChartEdge > labelBbox.width + this.getLabels().offset;
    }
    return distanceToChartEdge > labelBbox.height + this.getLabels().offset;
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

  getLabelDomRect(d: BarDatum<TOrdinalValue>): DOMRect {
    const selection = this.barGroups
      .selectAll<SVGTextElement, BarDatum<TOrdinalValue>>(
        `.${this.class.label}`
      )
      .filter((datum) => datum.index === d.index);
    const label = selection.node();
    if (!label) {
      throw new Error(`Bars: the bar with index ${d.index} has no label.`);
    }
    return label.getBoundingClientRect();
  }

  getLabelX(d: BarDatum<TOrdinalValue>, bbox: DOMRect): number {
    if (this.config.dimensions.x === 'ordinal') {
      return this.getBarWidthOrdinal() / 2;
    }
    return this.getLabelQuantitativeAxisPosition(d, bbox);
  }

  getLabelY(d: BarDatum<TOrdinalValue>, bbox: DOMRect): number {
    if (this.config.dimensions.y === 'ordinal') {
      return this.getBarHeightOrdinal() / 2;
    }
    return this.getLabelQuantitativeAxisPosition(d, bbox);
  }

  getLabelQuantitativeAxisPosition(
    d: BarDatum<TOrdinalValue>,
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
      ? this.getLabels().offset
      : -this.getLabels().offset;
  }

  getLabelPositionForNumericValue(
    d: BarDatum<TOrdinalValue>,
    bbox: DOMRect
  ): number {
    const isPositiveValue = this.isPositive(d.quantitative);
    const origin = this.getLabelOrigin(d, isPositiveValue);
    const placeLabelOutsideBar = this.labelFitsOutsideBar(d, bbox);
    if (
      (this.config.dimensions.isVertical && placeLabelOutsideBar) ||
      (this.config.dimensions.isHorizontal && !placeLabelOutsideBar)
    ) {
      return isPositiveValue
        ? origin - this.getLabels().offset
        : origin + this.getLabels().offset;
    }
    return isPositiveValue
      ? origin + this.getLabels().offset
      : origin - this.getLabels().offset;
  }

  getLabelOrigin(d: BarDatum<TOrdinalValue>, isPositiveValue: boolean): number {
    if (this.config.dimensions.isHorizontal) {
      return isPositiveValue ? this.getBarDimensionQuantitative(d, 'x') : 0;
    }
    return isPositiveValue ? 0 : this.getBarDimensionQuantitative(d, 'y');
  }

  positionZeroOrNonNumericValueLabelInPositiveDirection(): boolean {
    const quantitativeValues = this.config.quantitative.values;
    const someValuesArePositive = quantitativeValues.some((x) =>
      this.isPositive(x)
    );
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

  private isPositive(value: NumberValue): boolean {
    return isNumber(value) && value > 0;
  }

  isZeroOrNonNumeric(value: NumberValue): value is 0 | null | undefined {
    return value === 0 || !isNumber(value);
  }

  /**
   * Returns the interaction for the bar that the target element belongs to. The label of a bar
   *  belongs to it, and so does its background if the config's backgrounds have events.
   */
  interactionAt(
    _pointer: ChartPoint,
    target: Element | null
  ): BarsInteraction<Datum, TOrdinalValue> | null {
    if (
      !target ||
      !this.isDrawn() ||
      !this.elRef.nativeElement.contains(target) ||
      !target.matches(
        `${this.getBarEventElementsSelector()}, .${this.class.label}`
      )
    ) {
      return null;
    }
    const index = this.getRowIndex(target);
    return index === undefined ? null : this.interactionFor(index);
  }

  interactionFor(index: number): BarsInteraction<Datum, TOrdinalValue> | null {
    if (!this.isDrawn()) return null;
    const { config } = this;
    const bars = this.getDrawnBars();
    const bar = bars.find((other) => other.index === index);
    if (!bar) return null;
    const bounds = this.getBarBounds(bar.element, index);
    // Dates are compared by time, as they are on the scale.
    const getOrdinalKey = (i: number) => config.ordinal.values[i]?.valueOf();
    return {
      ...getBarsInteractionDatum(config, index),
      anchor: {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      },
      bounds,
      config,
      element: bar.element,
      group: bars
        .filter((other) => getOrdinalKey(other.index) === getOrdinalKey(index))
        .map((other) => getBarsInteractionDatum(config, other.index)),
    };
  }

  /**
   * Whether the bars in the DOM were drawn from the current config and scales. They are not
   *  before the first draw, or if the chart's scales do not fit the config.
   */
  private isDrawn(): boolean {
    return (
      this.drawnFrom !== undefined &&
      this.drawnFrom.config === this.config &&
      this.drawnFrom.scales === this.scales
    );
  }

  /** Returns every bar that is drawn from a row of the data, in drawn order. */
  private getDrawnBars(): { element: SVGRectElement; index: number }[] {
    return select<SVGGElement, unknown>(this.elRef.nativeElement)
      .selectAll<SVGRectElement, unknown>(`.${this.class.bar}`)
      .nodes()
      .flatMap((element) => {
        const index = this.getRowIndex(element);
        return index === undefined ? [] : [{ element, index }];
      });
  }

  /**
   * Returns the index of the row that a bar, label or background is drawn from, or undefined
   *  if there is no such row.
   */
  protected getRowIndex(element: Element): number | undefined {
    return this.getGroupDatum<number>(element);
  }

  /** Returns the rectangle of a bar as it is when any transition has ended. */
  protected getBarBounds(_bar: SVGRectElement, index: number): ChartRect {
    const datum = this.getBarDatumFromIndex(index);
    return {
      height: this.getBarHeight(datum),
      width: this.getBarWidth(datum),
      x: this.getBarX(datum),
      y: this.getBarY(datum),
    };
  }

  /**
   * Returns what D3 bound to the group around a bar. It is read from the group because a
   *  `select` from the groups, for example in an action, replaces what is bound to the bar.
   */
  protected getGroupDatum<GroupDatum>(element: Element): GroupDatum {
    return select<Element | null, GroupDatum>(element.parentElement).datum();
  }

  private getBarEventElementsSelector(): string {
    return this.config.spec.backgrounds?.events
      ? `.${this.class.bar}, .${this.class.background}`
      : `.${this.class.bar}`;
  }

  updateBarElements(): void {
    const bars = select(this.elRef.nativeElement).selectAll<
      SVGRectElement,
      number
    >(this.getBarEventElementsSelector());
    const labels = select(this.elRef.nativeElement).selectAll<
      SVGTextElement,
      number
    >(`.${this.class.label}`);
    this.bars.next(bars);
    this.labels.next(labels);
  }

  getTooltipData(datum: Datum): BarsTooltipDatum<Datum> {
    const ordinalValue = this.config.spec.ordinal.formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config.spec.ordinal.formatFunction
        )
      : this.config.spec.ordinal
          .valueAccessor(datum, this.config.spec.data.indexOf(datum))
          .toString();
    const quantitativeValue = this.config.spec.quantitative.formatFunction
      ? ValueUtilities.customFormat(
          datum,
          this.config.spec.quantitative.formatFunction
        )
      : formatNumber(
          this.config.spec.quantitative.valueAccessor(datum),
          this.config.spec.quantitative.formatSpecifier
        );
    const category = this.config.spec.color.valueAccessor(datum);
    const tooltipData: BarsTooltipDatum<Datum> = {
      datum,
      color: this.config.color.scale(category),
      values: {
        x:
          this.config.dimensions.x === 'ordinal'
            ? ordinalValue
            : quantitativeValue,
        y:
          this.config.dimensions.y === 'ordinal'
            ? ordinalValue
            : quantitativeValue,
        category,
      },
    };
    return tooltipData;
  }

  /** Returns undefined if no row of the data has the values of the bar. */
  getSourceDatumFromBarDatum(
    barDatum: BarDatum<TOrdinalValue>
  ): Datum | undefined {
    return this.config.spec.data.find(
      (d, i) =>
        this.config.ordinal.values[barDatum.index] ===
          this.config.spec.ordinal.valueAccessor(d, i) &&
        this.config.quantitative.values[barDatum.index] ===
          this.config.spec.quantitative.valueAccessor(d)
    );
  }
}
