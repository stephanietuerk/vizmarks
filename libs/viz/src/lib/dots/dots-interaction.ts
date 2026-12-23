import { DataValue, NumberValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import { formatVisualValue } from '../data-dimensions/visual-value';
import {
  InteractionDatum,
  MarksInteraction,
} from '../interaction/marks-interaction';
import { DotsConfig } from './config/dots-config';

/**
 * The values of the dimensions of dots. The type of each depends on whether the dimension is
 *  ordinal or categorical, quantitative, or a date. A `fill` or `radius` that is the same for
 *  every dot has an empty string as its value.
 */
export interface DotsInteractionValues {
  readonly fill: string | NumberValue;
  readonly radius: string | NumberValue;
  readonly x: DataValue | null | undefined;
  readonly y: DataValue | null | undefined;
}

/**
 * What dots report about a dot.
 *
 * `anchor` is the center of the dot, and `bounds` the square around it, without its stroke.
 *  `group` holds the dot alone.
 */
export type DotsInteraction<Datum> = MarksInteraction<
  Datum,
  DotsInteractionValues
>;

/**
 * Describes the row at an index of a config's data.
 *
 * @param color The fill that the dot is drawn with.
 */
export function getDotsInteractionDatum<Datum>(
  config: DotsConfig<Datum>,
  index: number,
  color: string
): InteractionDatum<Datum, DotsInteractionValues> {
  const { fill, radius, spec, x, y } = config;
  const datum = spec.data[index];
  return {
    color,
    datum,
    formatted: {
      fill: formatVisualValue(spec.fill, datum),
      radius: formatVisualValue(spec.radius, datum),
      x: formatPositionValue(spec.x, datum, index),
      y: formatPositionValue(spec.y, datum, index),
    },
    index,
    values: {
      fill: fill.values[index],
      radius: radius.values[index],
      x: x.values[index],
      y: y.values[index],
    },
  };
}
