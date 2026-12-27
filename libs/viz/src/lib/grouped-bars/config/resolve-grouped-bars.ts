import { BarsSpec, GroupedBarsLayoutSpec } from '../../bars/config/bars-spec';
import {
  getCategoryBarKey,
  resolveBarsCategories,
} from '../../bars/config/resolve-bars';
import { DataValue } from '../../core/types/values';
import { resolveQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { GroupedBarsConfig } from './grouped-bars-config';

/**
 * With a `multiples` dimension, the domains that come from the data come from the datums that
 *  are in some chart of the set, as for simple bars.
 */
export function resolveGroupedBars<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue, GroupedBarsLayoutSpec>
): GroupedBarsConfig<Datum, TOrdinalValue> {
  const {
    dimensions,
    ordinal,
    color,
    quantitativeValues,
    hasNegativeValues,
    multiples,
    isInSomeChart,
  } = resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    ordinal,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues,
      undefined,
      isInSomeChart
    ),
    hasNegativeValues,
    barKey: getCategoryBarKey(ordinal, color),
    layout: {
      kind: 'grouped',
      groups: color.domain,
      intraGroupPadding: spec.layout.intraGroupPadding,
    },
    multiples,
  };
}
