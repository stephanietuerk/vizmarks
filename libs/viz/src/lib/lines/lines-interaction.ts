import { ContinuousValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import { formatVisualValue } from '../data-dimensions/visual-value';
import {
  InteractionDatum,
  MarksInteraction,
} from '../interaction/marks-interaction';
import { LinesConfig } from './config/lines-config';

/**
 * The values of the dimensions of lines. `color` is the category of the line, or an empty
 *  string if no stroke color dimension is set. `x` and `y` are never missing, because a row
 *  without either is not drawn.
 */
export interface LinesInteractionValues {
  readonly color: string;
  readonly x: ContinuousValue;
  readonly y: number;
}

/**
 * What lines report about a point on a line.
 *
 * `anchor` is the point, and `bounds` a rectangle with no size at the point. `element` is the
 *  marker of the point, or null if the lines have no point markers. `group` holds the points
 *  of all lines at exactly the same x value.
 */
export type LinesInteraction<Datum> = MarksInteraction<
  Datum,
  LinesInteractionValues
>;

/** Describes the row at an index of a config's data. Throws if the row is not drawn. */
export function getLinesInteractionDatum<Datum>(
  config: LinesConfig<Datum>,
  index: number
): InteractionDatum<Datum, LinesInteractionValues> {
  const { spec } = config;
  const datum = spec.data[index];
  const color = config.color.values[index];
  const x = config.x.values[index];
  const y = config.y.values[index];
  if (x === null || x === undefined || y === null || y === undefined) {
    throw new Error(
      `Lines: the datum at index ${index} is not drawn, because it has no x or y value.`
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
 * Returns the indices of the data that are drawn at the same x value as an index, in drawn
 *  order: by line, then in data order. Dates are the same if their times are.
 */
export function getIndicesAtSameX<Datum>(
  config: LinesConfig<Datum>,
  index: number
): number[] {
  const x = Number(config.x.values[index]);
  return config.lines
    .flatMap(([, indices]) => indices)
    .filter((i) => Number(config.x.values[i]) === x);
}
