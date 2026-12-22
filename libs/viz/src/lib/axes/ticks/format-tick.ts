import { format, utcFormat } from 'd3';
import { DataValue } from '../../core/types/values';

/** A D3 format string, or a function that returns the label of a tick. */
export type TickFormat<Tick> = string | ((value: Tick) => string);

/** Returns the label of a tick. A string that is not a number has no number format, so it is its own label. */
export function formatTick<Tick extends DataValue>(
  value: Tick,
  tickFormat: TickFormat<Tick>
): string {
  if (typeof tickFormat === 'function') return tickFormat(value);
  if (value instanceof Date) return utcFormat(tickFormat)(value);
  const number = Number(value);
  return isNaN(number) ? String(value) : format(tickFormat)(number);
}
