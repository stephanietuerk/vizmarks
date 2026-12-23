import { ascending, extent, rollup, stack } from 'd3';
import {
  ContinuousValue,
  DataValue,
  DateValue,
  NumberValue,
} from '../../core/types/values';
import { isDate, isNumber } from '../../core/utilities/type-guards';
import { resolveContinuousChartPosition } from '../../data-dimensions/chart-position';
import {
  getNumberValues,
  resolveQuantitativeChartPosition,
} from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import {
  ResolvedCategoricalVisualValue,
  resolveCategoricalVisualValue,
} from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { StackedAreaConfig, StackedAreaDatum } from './stacked-area-config';
import { StackedAreaRow, StackedAreaSpec } from './stacked-area-spec';

/** A datum that has a place in the stack. */
interface StackableDatum {
  readonly i: number;
  readonly x: ContinuousValue;
}

export function resolveStackedArea<Datum, CategoricalDomain extends DataValue>(
  spec: StackedAreaSpec<Datum, CategoricalDomain>
): StackedAreaConfig<Datum, CategoricalDomain> {
  const x = resolveContinuousChartPosition(spec.x, spec.data);
  const color = resolveCategoricalVisualValue(spec.color, spec.data, 'Color');
  const yValues = getNumberValues(spec.y, spec.data);
  const stackableData = getStackableData(x.values, color);
  const seriesCategories = spec.categoricalOrder
    ? spec.categoricalOrder.slice().reverse()
    : color.domain;
  const series = getStackSeries(
    spec,
    seriesCategories,
    stackableData,
    color.values,
    yValues
  );
  return {
    spec,
    x,
    y: resolveQuantitativeChartPosition(
      spec.y,
      yValues,
      getStackExtent(series)
    ),
    color,
    valueIndices: stackableData.map(({ i }) => i),
    series,
    seriesCategories,
  };
}

/** Returns the data that have an x value and a category in the color domain. */
function getStackableData<CategoricalDomain extends DataValue>(
  xValues: readonly (NumberValue | DateValue)[],
  color: ResolvedCategoricalVisualValue<CategoricalDomain, string>
): StackableDatum[] {
  return xValues.flatMap((x, i) =>
    isContinuousValue(x) && color.domainIncludes(color.values[i])
      ? [{ i, x }]
      : []
  );
}

/** Whether a value is a valid date or a number other than NaN. */
function isContinuousValue(
  value: NumberValue | DateValue
): value is ContinuousValue {
  return isDate(value) || (isNumber(value) && !Number.isNaN(value));
}

function getStackSeries<Datum, CategoricalDomain extends DataValue>(
  spec: StackedAreaSpec<Datum, CategoricalDomain>,
  seriesCategories: readonly CategoricalDomain[],
  stackableData: readonly StackableDatum[],
  categories: readonly CategoricalDomain[],
  yValues: readonly NumberValue[]
): StackedAreaDatum<CategoricalDomain>[] {
  const rows = rollup(
    stackableData,
    ([{ i }]) => i,
    ({ x }) => x,
    ({ i }) => categories[i]
  );
  const stackedSeries = stack<
    StackedAreaRow<CategoricalDomain>,
    CategoricalDomain
  >()
    .keys(seriesCategories)
    .value(([, indexByCategory], category) => {
      const i = indexByCategory.get(category);
      // A category with no datum at this x value, and a null value, both count as 0.
      return (i === undefined ? undefined : yValues[i]) ?? 0;
    })
    .order(spec.stackOrder)
    .offset(spec.stackOffset)(
    // The data can hold x values in any order, but an area is drawn from point to point.
    [...rows].sort(([a], [b]) => ascending(a, b))
  );
  return stackedSeries.map((series) =>
    series.map((point) =>
      Object.assign(point, { i: point.data[1].get(series.key) })
    )
  );
}

/**
 * Returns [0, 0] for a stack with no points, so that the domain does not fall back to values
 *  that are not stacked.
 */
function getStackExtent<CategoricalDomain extends DataValue>(
  series: readonly StackedAreaDatum<CategoricalDomain>[]
): readonly [number, number] {
  const [low, high] = extent(
    series.flatMap((area) => area.flatMap((point) => [point[0], point[1]]))
  );
  return [low ?? 0, high ?? 0];
}
