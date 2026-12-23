import { BarsSpec, GroupedBarsLayoutSpec } from '../../bars/config/bars-spec';
import {
  getCategoryBarKey,
  getIndicesInBothDomains,
  resolveBarsCategories,
} from '../../bars/config/resolve-bars';
import { DataValue } from '../../core/types/values';
import { resolveQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { GroupedBarsConfig } from './grouped-bars-config';

export function resolveGroupedBars<Datum, TCategoricalValue extends DataValue>(
  spec: BarsSpec<Datum, TCategoricalValue, GroupedBarsLayoutSpec>
): GroupedBarsConfig<Datum, TCategoricalValue> {
  const {
    dimensions,
    categorical,
    color,
    quantitativeValues,
    hasNegativeValues,
  } = resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    categorical,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues
    ),
    valueIndices: getIndicesInBothDomains(categorical, color),
    hasNegativeValues,
    barKey: getCategoryBarKey(categorical, color),
    layout: {
      kind: 'grouped',
      groups: color.domain,
      intraGroupPadding: spec.layout.intraGroupPadding,
    },
  };
}
