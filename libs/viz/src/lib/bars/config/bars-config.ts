import { DataValue } from '../../core/types/values';
import { ResolvedQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { ResolvedCategoricalChartPosition } from '../../data-dimensions/categorical/categorical-chart-position/categorical-chart-position-spec';
import { ResolvedCategoricalVisualValue } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { StackDatum } from '../../stacked-bars/config/stack-datum';
import { BarsDimensions } from './bars-dimensions';
import { BarsSpec } from './bars-spec';

export interface SimpleBarsLayout {
  readonly kind: 'simple';
}

export interface GroupedBarsLayout {
  readonly kind: 'grouped';
  /** The categories that share the band of a categorical value, in order. */
  readonly groups: readonly string[];
  readonly intraGroupPadding: number;
}

export interface StackedBarsLayout<TCategoricalValue extends DataValue> {
  readonly kind: 'stacked';
  /** One array of stacked bars per category, in the order of `color.domain`. */
  readonly series: readonly (readonly StackDatum<TCategoricalValue>[])[];
}

export type BarsLayout<TCategoricalValue extends DataValue> =
  SimpleBarsLayout | GroupedBarsLayout | StackedBarsLayout<TCategoricalValue>;

/**
 * What a bars component draws: the user's spec, and everything that is derived from the
 *  spec's data. Made in one step by `getConfig()` and never changed. To change a chart, make
 *  a new config.
 */
export interface BarsConfig<
  Datum,
  TCategoricalValue extends DataValue,
  TLayout extends BarsLayout<TCategoricalValue> = BarsLayout<TCategoricalValue>,
> {
  readonly spec: BarsSpec<Datum, TCategoricalValue>;
  readonly dimensions: BarsDimensions;
  readonly categorical: ResolvedCategoricalChartPosition<TCategoricalValue>;
  readonly quantitative: ResolvedQuantitativeChartPosition;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  /** The indices of the data that are drawn. */
  readonly valueIndices: readonly number[];
  readonly hasNegativeValues: boolean;
  /** Returns the key that joins the datum at an index to its elements when a chart redraws. */
  readonly barKey: (i: number) => string;
  /** How bars that share a categorical value are arranged. */
  readonly layout: TLayout;
}
