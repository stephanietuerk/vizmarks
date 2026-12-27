import { group } from 'd3';
import {
  canPosition,
  resolveContinuousChartPosition,
  ResolvedContinuousChartPosition,
} from '../../data-dimensions/chart-position';
import {
  getNumberValues,
  resolveQuantitativeChartPosition,
} from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { resolveCategoricalVisualValue } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { DataValue } from '../../core/types/values';
import {
  getIsInChart,
  getIsInSomeChart,
} from '../../data-dimensions/ordinal/ordinal-chart-multiple/chart-multiple-datums';
import { resolveOrdinalChartMultiple } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
import { PointMarkers } from '../../point-markers/point-markers';
import { LineSeries, LinesConfig, LinesMarkerDatum } from './lines-config';
import { LinesSpec } from './lines-spec';

/**
 * With a `multiples` dimension, the domains that come from the data come from the datums that
 *  are in some chart of the set.
 */
export function resolveLines<Datum>(
  spec: LinesSpec<Datum>
): LinesConfig<Datum> {
  const multiples =
    spec.multiples && resolveOrdinalChartMultiple(spec.multiples, spec.data);
  const isInSomeChart = getIsInSomeChart(spec.multiples, multiples);
  const x = resolveContinuousChartPosition(spec.x, spec.data, isInSomeChart);
  const y = resolveQuantitativeChartPosition(
    spec.y,
    getNumberValues(spec.y, spec.data),
    undefined,
    isInSomeChart
  );
  const color = resolveCategoricalVisualValue(
    spec.stroke.color,
    spec.data,
    'Lines Stroke Color',
    isInSomeChart
  );
  return { spec, x, y, color, multiples };
}

/**
 * Returns the indices of the datums of one chart whose category is in the color domain. Some
 *  may have no x or y value, and are not drawn; `getLines` returns the indices that are drawn.
 *
 * `multiple` is the chart's value. With a `multiples` dimension, the chart's datums are those
 *  whose `multiples` value equals it, and there are none if it is undefined or not in the
 *  `multiples` domain. With no `multiples` dimension, every chart has all of the data,
 *  whatever `multiple` is.
 */
export function getLinesValueIndices<Datum>(
  config: LinesConfig<Datum>,
  multiple: DataValue | undefined
): number[] {
  const { color } = config;
  const isInChart = getIsInChart(config.multiples, multiple);
  return color.values
    .map((_, i) => i)
    .filter((i) => isInChart(i) && color.domainIncludes(color.values[i]));
}

/**
 * Returns the lines of one chart: one entry for each category that has a datum among the
 *  chart's datums with both an x and a y value. Indices are indices into the config's data.
 *
 * `multiple` is the chart's value, as for `getLinesValueIndices`.
 */
export function getLines<Datum>(
  config: LinesConfig<Datum>,
  multiple: DataValue | undefined
): LineSeries[] {
  const { x, y, color } = config;
  const drawnIndices = getLinesValueIndices(config, multiple).filter(
    (i) => hasPosition(x, i) && hasPosition(y, i)
  );
  return [...group(drawnIndices, (i) => color.values[i])];
}

/**
 * Whether the datum at an index can be placed. `canPosition` accepts NaN because its type is
 *  number, but no scale has a position for it, so here NaN is a missing value.
 */
function hasPosition(
  dimension: ResolvedContinuousChartPosition,
  i: number
): boolean {
  return canPosition(dimension, i) && !Number.isNaN(dimension.values[i]);
}

/**
 * Returns the datums that the line of a category joins, or an empty array if the category has
 *  no line among `lines`. `lines` are the lines of one chart, such as the `lines` of a lines
 *  component.
 */
export function getDataFromCategory<Datum>(
  config: LinesConfig<Datum>,
  lines: readonly LineSeries[],
  category: string
): Datum[] {
  const line = lines.find(([lineCategory]) => lineCategory === category);
  return line ? line[1].map((i) => config.spec.data[i]) : [];
}

/** Returns what the point markers at the given indices of the data are joined to. */
export function getLinesMarkerData<Datum>(
  config: LinesConfig<Datum>,
  pointMarkers: PointMarkers<Datum>,
  indices: readonly number[]
): LinesMarkerDatum[] {
  return indices.map((i) => ({
    key: `${config.color.values[i]}-${config.x.values[i]}`,
    index: i,
    category: config.color.values[i],
    display: pointMarkers.display(config.spec.data[i]) ? 'block' : 'none',
  }));
}
