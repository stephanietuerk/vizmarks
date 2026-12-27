import { DataValue } from '../../core/types/values';
import { ResolvedQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { ResolvedOrdinalChartPosition } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-spec';
import { ResolvedCategoricalVisualValue } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { StackDatum } from '../../stacked-bars/config/stack-datum';
import { BarsDimensions } from './bars-dimensions';
import { BarsSpec } from './bars-spec';

export interface SimpleBarsLayout {
  readonly kind: 'simple';
}

export interface GroupedBarsLayout {
  readonly kind: 'grouped';
  /** The categories that share the band of an ordinal value, in order. */
  readonly groups: readonly string[];
  readonly intraGroupPadding: number;
}

export interface StackedBarsLayout<TOrdinalValue extends DataValue> {
  readonly kind: 'stacked';
  /** One array of stacked bars per category, in the order of `color.domain`. */
  readonly series: readonly (readonly StackDatum<TOrdinalValue>[])[];
}

export type BarsLayout<TOrdinalValue extends DataValue> =
  SimpleBarsLayout | GroupedBarsLayout | StackedBarsLayout<TOrdinalValue>;

/**
 * What a bars component draws: the user's spec, and everything that is derived from all of
 *  the spec's data. Made in one step by `build()` and never changed. To change a chart, make
 *  a new config.
 *
 * What depends on which datums a chart draws is not on the config: `getChartBars` returns it.
 */
export interface BarsConfig<
  Datum,
  TOrdinalValue extends DataValue,
  TLayout extends BarsLayout<TOrdinalValue> = BarsLayout<TOrdinalValue>,
> {
  readonly spec: BarsSpec<Datum, TOrdinalValue>;
  readonly dimensions: BarsDimensions;
  readonly ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>;
  readonly quantitative: ResolvedQuantitativeChartPosition;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  readonly hasNegativeValues: boolean;
  /** Returns the key that joins the datum at an index to its elements when a chart redraws. */
  readonly barKey: (i: number) => string;
  /** How bars that share an ordinal value are arranged. */
  readonly layout: TLayout;
}

/**
 * What a bars component draws of a config in one chart. Indices are indices into the config's
 *  whole data.
 */
export interface ChartBars {
  /** The indices of the chart's datums that have a bar. */
  readonly valueIndices: readonly number[];
}
