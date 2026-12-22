import { AxisTimeInterval, formatSpecifier } from 'd3';
import { ContinuousValue } from '../../core/types/values';
import { TickFormat } from '../ticks/format-tick';
import { QuantitativeTicks } from '../ticks/ticks';

/**
 * Returns what to pass to D3's `axis.ticks()`: the count that the user asked for, or one that fits
 *  the length, reduced if the format would give neighboring ticks the same label.
 */
export function getTickCount<Tick extends ContinuousValue>(
  ticks: Pick<QuantitativeTicks<Tick>, 'count' | 'spacing'>,
  length: number,
  format: TickFormat<Tick>,
  domain: readonly Tick[]
): number | AxisTimeInterval {
  const count = ticks.count || getCountForLength(length, ticks.spacing);
  if (typeof format !== 'string' || typeof count !== 'number') return count;
  return Math.min(
    Math.round(count),
    getMaxCountForFormat(format, domain) ?? Infinity
  );
}

function getCountForLength(length: number, spacing: number): number {
  return Math.max(1, Math.floor(length / spacing));
}

export function getMaxCountForFormat(
  format: string,
  [start, end]: readonly ContinuousValue[]
): number | null {
  return start instanceof Date && end instanceof Date
    ? getMaxCountForDateFormat(format, start, end)
    : getMaxCountForNumberFormat(format, Number(start), Number(end));
}

function getMaxCountForNumberFormat(
  format: string,
  start: number,
  end: number
): number | null {
  if (!format.includes('.')) return null;
  const { type, precision } = formatSpecifier(format);
  // For all other types, the precision is a number of significant digits or is ignored.
  if (precision === undefined || (type !== 'f' && type !== '%')) return null;
  const decimalPlaces = type === '%' ? precision + 2 : precision;
  const minStep = Math.pow(10, -1 * decimalPlaces);
  return Math.max(1, Math.round((end - start) / minStep));
}

function getMaxCountForDateFormat(
  format: string,
  start: Date,
  end: Date
): number | null {
  // Year-only formatters: %Y, %y
  if (format === '%Y' || format === '%y') {
    const startYear = start.getUTCFullYear();
    const endYear = end.getUTCFullYear();
    return endYear - startYear + 1;
  }

  // Quarter formatter: %Y Q%q
  if (format === '%Y Q%q') {
    const startYear = start.getUTCFullYear();
    const startQuarter = Math.floor(start.getUTCMonth() / 3);
    const endYear = end.getUTCFullYear();
    const endQuarter = Math.floor(end.getUTCMonth() / 3);

    return (endYear - startYear) * 4 + (endQuarter - startQuarter) + 1;
  }

  // Month-year formatters: %B %Y, %b %Y
  if (format === '%B %Y' || format === '%b %Y') {
    const startYear = start.getUTCFullYear();
    const startMonth = start.getUTCMonth();
    const endYear = end.getUTCFullYear();
    const endMonth = end.getUTCMonth();

    return (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  }

  // Full date formatters: %B %d, %Y
  if (
    format === '%B %d, %Y' ||
    format === '%m/%d/%Y' ||
    format === '%Y-%m-%d'
  ) {
    const timeDiff = end.getTime() - start.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    return daysDiff + 1;
  }

  // Additional common time formatters for completeness

  // Month formatters: %B (full month), %b (abbreviated), %m (numeric)
  if (format === '%B' || format === '%b' || format === '%m') {
    const startYear = start.getUTCFullYear();
    const startMonth = start.getUTCMonth();
    const endYear = end.getUTCFullYear();
    const endMonth = end.getUTCMonth();

    return (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  }

  // Day formatters: %d (day of month), %e (day of month with space), %j (day of year)
  if (format === '%d' || format === '%e' || format === '%j') {
    const timeDiff = end.getTime() - start.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    return daysDiff + 1;
  }

  // Week formatters: %U, %W (week of year)
  if (format === '%U' || format === '%W') {
    const timeDiff = end.getTime() - start.getTime();
    const weeksDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24 * 7));
    return weeksDiff + 1;
  }

  // For composite formats or unrecognized formats, return null to use default logic
  return null;
}
