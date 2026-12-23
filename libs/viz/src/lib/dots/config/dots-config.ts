import { DataValue } from '../../core/types/values';
import { ResolvedChartPosition } from '../../data-dimensions/chart-position';
import { ResolvedVisualValue } from '../../data-dimensions/visual-value';
import { DotsSpec } from './dots-spec';

/**
 * What a dots component draws: the user's spec, and everything that is derived from the
 *  spec's data. Made in one step by `getConfig()` and never changed. To change a chart, make
 *  a new config.
 */
export interface DotsConfig<
  Datum,
  XOrdinalDomain extends DataValue = string,
  YOrdinalDomain extends DataValue = string,
> {
  readonly spec: DotsSpec<Datum, XOrdinalDomain, YOrdinalDomain>;
  readonly x: ResolvedChartPosition<XOrdinalDomain>;
  /** If ordinal, the domain is reversed, so that its first value is at the top of the chart. */
  readonly y: ResolvedChartPosition<YOrdinalDomain>;
  readonly fill: ResolvedVisualValue<string>;
  readonly radius: ResolvedVisualValue<number>;
  /**
   * The indices of the data that have a dot: those with a value that can be placed on both axes.
   */
  readonly valueIndices: readonly number[];
}
