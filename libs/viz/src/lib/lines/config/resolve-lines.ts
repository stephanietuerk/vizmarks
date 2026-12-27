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
import { ChartDatumsCache } from '../../marks/config/chart-datums-cache';
import { PointMarkers } from '../../point-markers/point-markers';
import { ChartLines, LinesConfig, LinesMarkerDatum } from './lines-config';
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
  return { spec, x, y, color };
}

const chartLinesCache = new ChartDatumsCache<ChartLines>();

/**
 * Returns what a lines component draws of a config in one chart. `multiple` is the chart's
 *  value, or undefined for all the data. A config has no `multiples` dimension, so every chart
 *  draws all of its data, whatever `multiple` is.
 *
 * The result for a config and a value is computed once and is the same object on every call.
 */
export function getChartLines<Datum>(
  config: LinesConfig<Datum>,
  multiple: DataValue | undefined
): ChartLines {
  return chartLinesCache.get(config, multiple, () => {
    const { x, y, color } = config;
    const valueIndices = color.values
      .map((_, i) => i)
      .filter((i) => color.domainIncludes(color.values[i]));
    const drawnIndices = valueIndices.filter(
      (i) => hasPosition(x, i) && hasPosition(y, i)
    );
    return {
      valueIndices,
      lines: [...group(drawnIndices, (i) => color.values[i])],
    };
  });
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
 * Returns the datums that the line of a category joins in one chart, or an empty array if the
 *  category has no line there. `chartLines` is what `getChartLines` returns for the chart.
 */
export function getDataFromCategory<Datum>(
  config: LinesConfig<Datum>,
  chartLines: ChartLines,
  category: string
): Datum[] {
  const line = chartLines.lines.find(
    ([lineCategory]) => lineCategory === category
  );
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
