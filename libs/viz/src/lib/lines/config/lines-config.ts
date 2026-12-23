import { ResolvedContinuousChartPosition } from '../../data-dimensions/chart-position';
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
 * What a lines component draws: the user's spec, and everything that is derived from the
 *  spec's data. Made in one step by `getConfig()` and never changed. To change a chart, make
 *  a new config.
 */
export interface LinesConfig<Datum> {
  readonly spec: LinesSpec<Datum>;
  readonly x: ResolvedContinuousChartPosition;
  readonly y: ResolvedQuantitativeChartPosition;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  /**
   * The indices of the data whose category is in the color domain. Some may have no x or y
   *  value, and are not drawn. The indices that are drawn are in `lines`.
   */
  readonly valueIndices: readonly number[];
  /** One entry for each category that has a datum with both an x and a y value. */
  readonly lines: readonly LineSeries[];
}
