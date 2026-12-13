import { BarsSpec, GroupedBarsLayoutSpec } from '../../bars/config/bars-spec';
import {
  getCategoryBarKey,
  getIndicesInBothDomains,
  resolveBarsCategories,
} from '../../bars/config/resolve-bars';
import { DataValue } from '../../core/types/values';
import { resolveNumberChartPosition } from '../../data-dimensions/continuous-quantitative/number-chart-position/number-chart-position-spec';
import { GroupedBarsConfig } from './grouped-bars-config';

export function resolveGroupedBars<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue, GroupedBarsLayoutSpec>
): GroupedBarsConfig<Datum, TOrdinalValue> {
  const { dimensions, ordinal, color, quantitativeValues, hasNegativeValues } =
    resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    ordinal,
    color,
    quantitative: resolveNumberChartPosition(
      spec.quantitative,
      quantitativeValues
    ),
    valueIndices: getIndicesInBothDomains(ordinal, color),
    hasNegativeValues,
    barKey: getCategoryBarKey(ordinal, color),
    layout: {
      kind: 'grouped',
      groups: color.domain,
      intraGroupPadding: spec.layout.intraGroupPadding,
    },
  };
}
