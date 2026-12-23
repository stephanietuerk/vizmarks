import { extent, rollup, stack } from 'd3';
import { BarsSpec, StackedBarsLayoutSpec } from '../../bars/config/bars-spec';
import {
  BarsCategories,
  getCategoryBarKey,
  getIndicesInBothDomains,
  resolveBarsCategories,
} from '../../bars/config/resolve-bars';
import { DataValue } from '../../core/types/values';
import { resolveQuantitativeChartPosition } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { StackDatum, StackRow } from './stack-datum';
import { StackedBarsConfig } from './stacked-bars-config';

export function resolveStackedBars<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue, StackedBarsLayoutSpec>
): StackedBarsConfig<Datum, TOrdinalValue> {
  const categories = resolveBarsCategories(spec);
  const { dimensions, ordinal, color, quantitativeValues, hasNegativeValues } =
    categories;
  const valueIndices = getIndicesInBothDomains(ordinal, color);
  const series = getStackSeries(spec.layout, categories, valueIndices);
  return {
    spec,
    dimensions,
    ordinal,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues,
      getStackExtent(series)
    ),
    valueIndices,
    hasNegativeValues,
    barKey: getCategoryBarKey(ordinal, color),
    layout: { kind: 'stacked', series },
  };
}

function getStackSeries<TOrdinalValue extends DataValue>(
  layout: StackedBarsLayoutSpec,
  { ordinal, color, quantitativeValues }: BarsCategories<TOrdinalValue>,
  valueIndices: readonly number[]
): StackDatum<TOrdinalValue>[][] {
  const rows = rollup(
    valueIndices,
    ([i]) => i,
    (i) => ordinal.values[i],
    (i) => color.values[i]
  );
  const stackedSeries = stack<StackRow<TOrdinalValue>>()
    .keys(color.domain)
    .value(([, indexByCategory], category) => {
      const i = indexByCategory.get(category);
      // A category with no datum at this ordinal value, and a null value, both count as 0.
      return (i === undefined ? undefined : quantitativeValues[i]) ?? 0;
    })
    .order(layout.order)
    .offset(layout.offset)(rows);
  return stackedSeries.map((series) =>
    series.map((point) =>
      Object.assign(point, {
        i: point.data[1].get(series.key),
        ordinal: point.data[0],
      })
    )
  );
}

/**
 * Returns [0, 0] for a stack with no bars, so that the domain does not fall back to values
 *  that the ordinal or color domain excludes.
 */
function getStackExtent<TOrdinalValue extends DataValue>(
  series: readonly (readonly StackDatum<TOrdinalValue>[])[]
): readonly [number, number] {
  const [low, high] = extent(
    series.flatMap((bars) => bars.flatMap((d) => [d[0], d[1]]))
  );
  return [low ?? 0, high ?? 0];
}
