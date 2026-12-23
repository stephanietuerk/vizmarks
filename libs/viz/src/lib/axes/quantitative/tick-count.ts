import { formatSpecifier } from 'd3';
import { getCountForLength } from '../ticks/count-for-length';
import { TickFormat } from '../ticks/format-tick';
import { QuantitativeTicks } from '../ticks/ticks';

/**
 * Returns what to pass to D3's `axis.ticks()`: the count that the user asked for, or one that fits
 *  the length, reduced if the format would give neighboring ticks the same label.
 */
export function getTickCount<Tick extends number>(
  ticks: Pick<QuantitativeTicks<Tick>, 'count' | 'spacing'>,
  length: number,
  format: TickFormat<Tick>,
  domain: readonly Tick[]
): number {
  const count = ticks.count || getCountForLength(length, ticks.spacing);
  if (typeof format !== 'string') return count;
  return Math.min(
    Math.round(count),
    getMaxCountForFormat(format, domain) ?? Infinity
  );
}

/**
 * Returns the number of distinct labels that a number format can show in the domain, or null if
 *  the format does not limit it.
 */
export function getMaxCountForFormat(
  format: string,
  [start, end]: readonly number[]
): number | null {
  if (!format.includes('.')) return null;
  const { type, precision } = formatSpecifier(format);
  // For all other types, the precision is a number of significant digits or is ignored.
  if (precision === undefined || (type !== 'f' && type !== '%')) return null;
  const decimalPlaces = type === '%' ? precision + 2 : precision;
  const minStep = Math.pow(10, -1 * decimalPlaces);
  return Math.max(1, Math.round((end - start) / minStep));
}
