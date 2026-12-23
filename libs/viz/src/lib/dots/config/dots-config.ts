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
  XCategoricalDomain extends DataValue = string,
  YCategoricalDomain extends DataValue = string,
> {
  readonly spec: DotsSpec<Datum, XCategoricalDomain, YCategoricalDomain>;
  readonly x: ResolvedChartPosition<XCategoricalDomain>;
  /** If categorical, the domain is reversed, so that its first value is at the top of the chart. */
  readonly y: ResolvedChartPosition<YCategoricalDomain>;
  readonly fill: ResolvedVisualValue<string>;
  readonly radius: ResolvedVisualValue<number>;
  /** The indices of the data that are drawn: those with a position on both axes. */
  readonly valueIndices: readonly number[];
}
