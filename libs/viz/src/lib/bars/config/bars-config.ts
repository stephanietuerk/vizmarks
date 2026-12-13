import { DataValue } from '../../core/types/values';
import { ResolvedNumberChartPosition } from '../../data-dimensions/continuous-quantitative/number-chart-position/number-chart-position-spec';
import { ResolvedOrdinalChartPosition } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-spec';
import { ResolvedOrdinalVisualValue } from '../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value-spec';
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
 * What a bars component draws: the user's spec, and everything that is derived from the
 *  spec's data. Made in one step by `getConfig()` and never changed. To change a chart, make
 *  a new config.
 */
export interface BarsConfig<
  Datum,
  TOrdinalValue extends DataValue,
  TLayout extends BarsLayout<TOrdinalValue> = BarsLayout<TOrdinalValue>,
> {
  readonly spec: BarsSpec<Datum, TOrdinalValue>;
  readonly dimensions: BarsDimensions;
  readonly ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>;
  readonly quantitative: ResolvedNumberChartPosition;
  readonly color: ResolvedOrdinalVisualValue<string, string>;
  /** The indices of the data that are drawn. */
  readonly valueIndices: readonly number[];
  readonly hasNegativeValues: boolean;
  /** Returns the key that joins the datum at an index to its elements when a chart redraws. */
  readonly barKey: (i: number) => string;
  /** How bars that share an ordinal value are arranged. */
  readonly layout: TLayout;
}
