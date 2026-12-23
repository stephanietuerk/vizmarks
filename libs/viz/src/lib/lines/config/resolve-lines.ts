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
import { PointMarkers } from '../../point-markers/point-markers';
import { LinesConfig, LinesMarkerDatum } from './lines-config';
import { LinesSpec } from './lines-spec';

export function resolveLines<Datum>(
  spec: LinesSpec<Datum>
): LinesConfig<Datum> {
  const x = resolveContinuousChartPosition(spec.x, spec.data);
  const y = resolveQuantitativeChartPosition(
    spec.y,
    getNumberValues(spec.y, spec.data)
  );
  const color = resolveCategoricalVisualValue(
    spec.stroke.color,
    spec.data,
    'Lines Stroke Color'
  );
  const valueIndices = color.values
    .map((_, i) => i)
    .filter((i) => color.domainIncludes(color.values[i]));
  const drawnIndices = valueIndices.filter(
    (i) => hasPosition(x, i) && hasPosition(y, i)
  );
  return {
    spec,
    x,
    y,
    color,
    valueIndices,
    lines: [...group(drawnIndices, (i) => color.values[i])],
  };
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

/** Returns the data that the line of a category joins, or an empty array if the category has no line. */
export function getDataFromCategory<Datum>(
  config: LinesConfig<Datum>,
  category: string
): Datum[] {
  const line = config.lines.find(([lineCategory]) => lineCategory === category);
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
