import { DataValue } from '../../core/types/values';
import { ResolvedQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { ResolvedOrdinalChartMultiple } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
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
 * What depends on which datums a chart draws is not on the config: the bars component holds
 *  the `valueIndices` of the datums that it draws.
 *
 * With a `multiples` dimension, the domains of `ordinal`, `quantitative` and `color`, and
 *  `hasNegativeValues`, come from the datums that are in some chart of the set, so that every
 *  chart has the same domains.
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
  /**
   * The dimension that assigns each datum to one chart of a set, or undefined if the config
   *  draws all of its data in every chart. Simple and grouped bars may have one; stacked bars never
   *  do.
   *
   * `multiples.domain` has one value for each chart of the set. Give each chart one of them
   *  with `[multiple]`, for example
   *  `@for (value of config.multiples.domain; track value) { <vic-xy-chart [multiple]="value"> ... }`.
   */
  readonly multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined;
}
