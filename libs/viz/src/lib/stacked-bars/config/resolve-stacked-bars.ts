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

export function resolveStackedBars<Datum, TCategoricalValue extends DataValue>(
  spec: BarsSpec<Datum, TCategoricalValue, StackedBarsLayoutSpec>
): StackedBarsConfig<Datum, TCategoricalValue> {
  const categories = resolveBarsCategories(spec);
  const {
    dimensions,
    categorical,
    color,
    quantitativeValues,
    hasNegativeValues,
  } = categories;
  const valueIndices = getIndicesInBothDomains(categorical, color);
  const series = getStackSeries(spec.layout, categories, valueIndices);
  return {
    spec,
    dimensions,
    categorical,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues,
      getStackExtent(series)
    ),
    valueIndices,
    hasNegativeValues,
    barKey: getCategoryBarKey(categorical, color),
    layout: { kind: 'stacked', series },
  };
}

function getStackSeries<TCategoricalValue extends DataValue>(
  layout: StackedBarsLayoutSpec,
  { categorical, color, quantitativeValues }: BarsCategories<TCategoricalValue>,
  valueIndices: readonly number[]
): StackDatum<TCategoricalValue>[][] {
  const rows = rollup(
    valueIndices,
    ([i]) => i,
    (i) => categorical.values[i],
    (i) => color.values[i]
  );
  const stackedSeries = stack<StackRow<TCategoricalValue>>()
    .keys(color.domain)
    .value(([, indexByCategory], category) => {
      const i = indexByCategory.get(category);
      // A category with no datum at this categorical value, and a null value, both count as 0.
      return (i === undefined ? undefined : quantitativeValues[i]) ?? 0;
    })
    .order(layout.order)
    .offset(layout.offset)(rows);
  return stackedSeries.map((series) =>
    series.map((point) =>
      Object.assign(point, {
        i: point.data[1].get(series.key),
        categorical: point.data[0],
      })
    )
  );
}

/**
 * Returns [0, 0] for a stack with no bars, so that the domain does not fall back to values
 *  that the categorical or color domain excludes.
 */
function getStackExtent<TCategoricalValue extends DataValue>(
  series: readonly (readonly StackDatum<TCategoricalValue>[])[]
): readonly [number, number] {
  const [low, high] = extent(
    series.flatMap((bars) => bars.flatMap((d) => [d[0], d[1]]))
  );
  return [low ?? 0, high ?? 0];
}
