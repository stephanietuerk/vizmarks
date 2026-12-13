import { SeriesPoint } from 'd3';
import { DataValue } from '../../core/types/values';
import { ResolvedContinuousChartPosition } from '../../data-dimensions/chart-position';
import { ResolvedNumberChartPosition } from '../../data-dimensions/continuous-quantitative/number-chart-position/number-chart-position-spec';
import { ResolvedOrdinalVisualValue } from '../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value-spec';
import { StackedAreaRow, StackedAreaSpec } from './stacked-area-spec';

/** One point of an area. */
export type StackedAreaPoint<CategoricalDomain extends DataValue> = SeriesPoint<
  StackedAreaRow<CategoricalDomain>
> & {
  /** The index of the source datum, or undefined if the category has no datum at this x value. */
  readonly i: number | undefined;
};

/** One area: its points, in order of x value. */
export type StackedAreaDatum<CategoricalDomain extends DataValue> =
  StackedAreaPoint<CategoricalDomain>[];

/**
 * What a stacked area component draws: the user's spec, and everything that is derived from
 *  the spec's data. Made in one step by `getConfig()` and never changed. To change a chart,
 *  make a new config.
 */
export interface StackedAreaConfig<Datum, CategoricalDomain extends DataValue> {
  readonly spec: StackedAreaSpec<Datum, CategoricalDomain>;
  readonly x: ResolvedContinuousChartPosition;
  /** The domain is the extent of the stack unless the user set one. */
  readonly y: ResolvedNumberChartPosition;
  readonly color: ResolvedOrdinalVisualValue<CategoricalDomain, string>;
  /** The indices of the data that are stacked: those with an x value and a category in the color domain. */
  readonly valueIndices: readonly number[];
  /** One area per category, in the order of `seriesCategories`. */
  readonly series: readonly StackedAreaDatum<CategoricalDomain>[];
  /** The category of each element of `series`, in the same order. */
  readonly seriesCategories: readonly CategoricalDomain[];
}
