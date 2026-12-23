import { CurveFactory, InternMap, Series } from 'd3';
import { ContinuousValue, DataValue } from '../../core/types/values';
import { ContinuousChartPositionSpec } from '../../data-dimensions/chart-position';
import { QuantitativeChartPositionSpec } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { CategoricalVisualValueSpec } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';

/** What D3 stacks: an x value, and the index of its source row per category. */
export type StackedAreaRow<CategoricalDomain extends DataValue> = [
  ContinuousValue,
  InternMap<CategoricalDomain, number>,
];

/** What the user asked for, as made by a stacked area config builder. Never changed after it is made. */
export interface StackedAreaSpec<Datum, CategoricalDomain extends DataValue> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly data: readonly Datum[];
  readonly datumClass: (d: Datum, i: number) => string;
  readonly color: CategoricalVisualValueSpec<Datum, CategoricalDomain, string>;
  /** The order of the categories from the top of the stack to the bottom, or undefined to use the color domain from the bottom up. */
  readonly categoricalOrder: readonly CategoricalDomain[] | undefined;
  readonly curve: CurveFactory;
  /**
   * The parameter is one `Series` because @types/d3-shape declares it so. At run time D3
   *  passes the array of all series.
   */
  readonly stackOrder: (
    series: Series<StackedAreaRow<CategoricalDomain>, CategoricalDomain>
  ) => Iterable<number>;
  readonly stackOffset: (
    series: Series<StackedAreaRow<CategoricalDomain>, CategoricalDomain>[],
    order: number[]
  ) => void;
  readonly x: ContinuousChartPositionSpec<Datum>;
  readonly y: QuantitativeChartPositionSpec<Datum>;
}
