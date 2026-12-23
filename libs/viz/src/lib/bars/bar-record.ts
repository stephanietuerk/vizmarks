import { DataValue, NumberValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import { MarkRecord } from '../interaction/mark-record';
import { MarkDescription } from '../interaction/mark-record-parts';
import { BarsConfig } from './config/bars-config';

/** The values of the dimensions of bars. One of `x` and `y` is ordinal, the other quantitative. */
export interface BarValues<TOrdinalValue extends DataValue> {
  readonly color: string;
  readonly x: TOrdinalValue | NumberValue;
  readonly y: TOrdinalValue | NumberValue;
}

/**
 * Describes one bar of bars, grouped bars or stacked bars.
 *
 * `anchor` is the center of the bar. `group` holds the records of every bar at the same ordinal
 *  value: the stack, the group, or the single bar.
 */
export type BarRecord<Datum, TOrdinalValue extends DataValue> = MarkRecord<
  Datum,
  BarValues<TOrdinalValue>
>;

/** Describes the bar for the datum at an index of a config's data. */
export function getBarDescription<Datum, TOrdinalValue extends DataValue>(
  config: BarsConfig<Datum, TOrdinalValue>,
  index: number
): MarkDescription<BarRecord<Datum, TOrdinalValue>> {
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
