import { ContinuousValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import { formatVisualValue } from '../data-dimensions/visual-value';
import { MarkRecord } from '../interaction/mark-record';
import { MarkDescription } from '../interaction/mark-record-parts';
import { ChartLines, LinesConfig } from './config/lines-config';

/**
 * The values of the dimensions of lines. `color` is the category of the line, or an empty
 *  string if no stroke color dimension is set. `x` and `y` are never missing, because a
 *  datum without either has no point.
 */
export interface LinePointValues {
  readonly color: string;
  readonly x: ContinuousValue;
  readonly y: number;
}

/**
 * Describes one point on a line, which is the mark that represents a datum. A line is a series of
 *  these marks.
 *
 * `anchor` is the point, and `bounds` a rectangle with no size at the point. `element` is the
 *  marker of the point, or null if the lines have no point markers. `group` holds the
 *  records of the points of all lines at exactly the same x value.
 */
export type LinePointRecord<Datum> = MarkRecord<Datum, LinePointValues>;

/** Describes the point for the datum at an index of a config's data. Throws if it has no point. */
export function getLinePointDescription<Datum>(
  config: LinesConfig<Datum>,
  index: number
): MarkDescription<LinePointRecord<Datum>> {
  const { spec } = config;
  const datum = spec.data[index];
  const color = config.color.values[index];
  const x = config.x.values[index];
  const y = config.y.values[index];
  if (x === null || x === undefined || y === null || y === undefined) {
    throw new Error(
      `Lines: the datum at index ${index} has no point, because it has no x or y value.`
    );
  }
  return {
    color: config.color.scale(color),
    datum,
    formatted: {
      color: formatVisualValue(spec.stroke.color, datum),
      x: formatPositionValue(spec.x, datum, index),
      y: formatPositionValue(spec.y, datum, index),
    },
    index,
    values: { color, x, y },
  };
}

/**
 * Returns the indices of a chart's datums whose points are at the same x value as that of an
 *  index, in drawn order: by line, then in data order. Dates are the same if their times are.
 */
export function getIndicesAtSameX<Datum>(
  config: LinesConfig<Datum>,
  chartLines: ChartLines,
  index: number
): number[] {
  const x = Number(config.x.values[index]);
  return chartLines.lines
    .flatMap(([, indices]) => indices)
    .filter((i) => Number(config.x.values[i]) === x);
}
