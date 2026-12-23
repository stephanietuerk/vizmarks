import { DataValue, NumberValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import {
  InteractionDatum,
  MarksInteraction,
} from '../interaction/marks-interaction';
import { BarsConfig } from './config/bars-config';

/** The values of the dimensions of bars. One of `x` and `y` is ordinal, the other quantitative. */
export interface BarsInteractionValues<TOrdinalValue extends DataValue> {
  readonly color: string;
  readonly x: TOrdinalValue | NumberValue;
  readonly y: TOrdinalValue | NumberValue;
}

/**
 * What bars, grouped bars and stacked bars report about a bar.
 *
 * `anchor` is the center of the bar. `group` holds the data of every bar at the same ordinal
 *  value: the stack, the group, or the single bar.
 */
export type BarsInteraction<
  Datum,
  TOrdinalValue extends DataValue,
> = MarksInteraction<Datum, BarsInteractionValues<TOrdinalValue>>;

/** Describes the row at an index of a config's data. */
export function getBarsInteractionDatum<Datum, TOrdinalValue extends DataValue>(
  config: BarsConfig<Datum, TOrdinalValue>,
  index: number
): InteractionDatum<Datum, BarsInteractionValues<TOrdinalValue>> {
  const { color, dimensions, spec } = config;
  const datum = spec.data[index];
  const category = color.values[index];
  return {
    color: color.scale(category),
    datum,
    formatted: {
      color: spec.color.formatFunction?.(datum) ?? String(category),
      x: formatPositionValue(spec[dimensions.x], datum, index),
      y: formatPositionValue(spec[dimensions.y], datum, index),
    },
    index,
    values: {
      color: category,
      x: config[dimensions.x].values[index],
      y: config[dimensions.y].values[index],
    },
  };
}
