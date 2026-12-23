import { AxisTimeInterval } from 'd3';
import { getCountForLength } from '../ticks/count-for-length';
import { TickFormat } from '../ticks/format-tick';
import { DateTicks } from '../ticks/ticks';

/**
 * Returns what to pass to D3's `axis.ticks()`: the count or time interval that the user asked for,
 *  or a count that fits the length. A count is reduced if a format string would give neighboring
 *  ticks the same label.
 */
export function getDateTickCount(
  ticks: Pick<DateTicks, 'count' | 'spacing'>,
  length: number,
  format: TickFormat<Date> | undefined,
  [start, end]: readonly Date[]
): number | AxisTimeInterval {
  const count = ticks.count || getCountForLength(length, ticks.spacing);
  if (typeof count !== 'number' || typeof format === 'function') return count;
  const maxCount =
    format === undefined ? null : getMaxCountForDateFormat(format, start, end);
  return Math.min(Math.round(count), maxCount ?? Infinity);
}

/**
 * Returns the number of distinct labels that a date format string can show between the two dates,
 *  or null if the format is not one that this function recognizes.
 */
export function getMaxCountForDateFormat(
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
