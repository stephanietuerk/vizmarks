import { Series } from 'd3';
import { DataValue } from '../../core/types/values';
import { QuantitativeChartPositionSpec } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { OrdinalChartMultipleSpec } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
import { OrdinalChartPositionSpec } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-spec';
import { CategoricalVisualValueSpec } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { FillDefinition } from '../../fill-definitions/fill-definitions';
import { BarsBackgrounds } from './backgrounds/bars-backgrounds';
import { BarsLabels } from './labels/bars-labels';

export interface SimpleBarsLayoutSpec {
  readonly kind: 'simple';
}

export interface GroupedBarsLayoutSpec {
  readonly kind: 'grouped';
  readonly intraGroupPadding: number;
}

export interface StackedBarsLayoutSpec {
  readonly kind: 'stacked';
  /**
   * The parameter is one `Series` because @types/d3-shape declares it so. At run time D3
   *  passes the array of all series.
   */
  readonly order: (series: Series<unknown, string>) => Iterable<number>;
  readonly offset: (series: Series<unknown, string>[], order: number[]) => void;
}

export type BarsLayoutSpec =
  SimpleBarsLayoutSpec | GroupedBarsLayoutSpec | StackedBarsLayoutSpec;

/** What the user asked for, as made by a bars config builder. Never changed after it is made. */
export interface BarsSpec<
  Datum,
  TOrdinalValue extends DataValue,
  TLayoutSpec extends BarsLayoutSpec = BarsLayoutSpec,
> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly data: readonly Datum[];
  readonly datumClass: (d: Datum, i: number) => string;
  readonly orientation: 'horizontal' | 'vertical';
  readonly ordinal: OrdinalChartPositionSpec<Datum, TOrdinalValue>;
  readonly quantitative: QuantitativeChartPositionSpec<Datum>;
  readonly color: CategoricalVisualValueSpec<Datum, string, string>;
  readonly customFills: readonly FillDefinition<Datum>[] | undefined;
  readonly labels: BarsLabels<Datum> | undefined;
  readonly backgrounds: BarsBackgrounds | undefined;
  readonly layout: TLayoutSpec;
  /**
   * The dimension that assigns each datum to one chart of a set, or undefined for one chart.
   *  Stacked bars never set it.
   */
  readonly multiples: OrdinalChartMultipleSpec<Datum, DataValue> | undefined;
}
