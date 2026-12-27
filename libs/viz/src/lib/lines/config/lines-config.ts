import { DataValue } from '../../core/types/values';
import { ResolvedContinuousChartPosition } from '../../data-dimensions/chart-position';
import { ResolvedOrdinalChartMultiple } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
import { ResolvedQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { ResolvedCategoricalVisualValue } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { LinesSpec } from './lines-spec';

/** One line: its category, and the indices of the data that it joins, in data order. */
export type LineSeries = readonly [
  category: string,
  indices: readonly number[],
];

/** What a point marker is joined to. */
export interface LinesMarkerDatum {
  readonly key: string;
  readonly index: number;
  readonly category: string;
  readonly display: string;
}

/**
 * What a lines component draws: the user's spec, and everything that is derived from all of
 *  the spec's data. Made in one step by `build()` and never changed. To change a chart, make
 *  a new config.
 *
 * What depends on which datums a chart draws is not on the config: the lines component holds
 *  the `valueIndices` and the `lines` of the datums that it draws.
 *
 * With a `multiples` dimension, the domains of `x`, `y` and `color` come from the datums that
 *  are in some chart of the set, so that every chart has the same domains.
 */
export interface LinesConfig<Datum> {
  readonly spec: LinesSpec<Datum>;
  readonly x: ResolvedContinuousChartPosition;
  readonly y: ResolvedQuantitativeChartPosition;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  /**
   * The dimension that assigns each datum to one chart of a set, or undefined if the config
   *  draws all of its data in every chart.
   *
   * `multiples.domain` has one value for each chart of the set. Give each chart one of them
   *  with `[multiple]`, for example
   *  `@for (value of config.multiples.domain; track value) { <vic-xy-chart [multiple]="value"> ... }`.
   */
  readonly multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined;
}
