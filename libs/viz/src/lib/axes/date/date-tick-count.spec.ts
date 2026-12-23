import { AxisTimeInterval, timeMonth } from 'd3';
import { TickFormat } from '../ticks/format-tick';
import { getDateTickCount, getMaxCountForDateFormat } from './date-tick-count';

const TWO_YEARS: readonly Date[] = [
  new Date(Date.UTC(2020, 0, 1)),
  new Date(Date.UTC(2021, 11, 31)),
];

function countOf(
  count: number | AxisTimeInterval | undefined,
  format: TickFormat<Date> | undefined,
  domain: readonly Date[] = TWO_YEARS,
  length = 400
): number | AxisTimeInterval {
  return getDateTickCount({ count, spacing: 40 }, length, format, domain);
}

function maxCount(format: string, start: Date, end: Date): number | null {
  return getMaxCountForDateFormat(format, start, end);
}

describe('getDateTickCount', () => {
  describe('without a count in the config', () => {
    it('divides the length by the tick spacing', () => {
      expect(countOf(undefined, undefined, TWO_YEARS, 500)).toBe(12);
      expect(countOf(undefined, '%B', TWO_YEARS, 250)).toBe(6);
    });
    it('returns at least 1', () => {
      expect(countOf(undefined, undefined, TWO_YEARS, 10)).toBe(1);
    });
  });

  describe('with a count in the config', () => {
    it('returns a time interval unchanged', () => {
      expect(countOf(timeMonth, '%Y')).toBe(timeMonth);
      expect(countOf(timeMonth, undefined)).toBe(timeMonth);
    });
    it('returns the count unchanged if the format is a function', () => {
      expect(countOf(8.4, (d) => String(d))).toBe(8.4);
    });
    it('rounds the count if the format is a string or is not set', () => {
      expect(countOf(8.4, '%B')).toBe(8);
      expect(countOf(8.4, undefined)).toBe(8);
    });
    it('does not limit the count if no format is set', () => {
      expect(countOf(100, undefined)).toBe(100);
    });
  });

  describe('with a date format', () => {
    it('limits the count to the number of labels the format can show', () => {
      expect(countOf(8, '%Y')).toBe(2);
    });
    it('keeps a count that is smaller than that number', () => {
      expect(countOf(8, '%B')).toBe(8);
    });
    it('keeps the count if the format is not recognized', () => {
      expect(countOf(8, '%Y-%m-%d %H:%M')).toBe(8);
    });
    it('does not read a period in a date format as a number of decimal places', () => {
      expect(countOf(10, '%d.%m.%Y')).toBe(10);
    });
  });
});

describe('getMaxCountForDateFormat', () => {
  const [start, end] = TWO_YEARS;

  it('returns null if the format is not a date format', () => {
    expect(maxCount('%.0f', start, end)).toBeNull();
  });
  it('returns null for unrecognized composite formats', () => {
    expect(maxCount('%Y-%m-%d %H:%M', start, end)).toBeNull();
  });

  describe('year formats', () => {
    it('returns the number of years for %Y', () => {
      expect(maxCount('%Y', start, end)).toBe(2);
    });
    it('returns the number of years for %y', () => {
      expect(maxCount('%y', start, end)).toBe(2);
    });
  });

  describe('quarter formats', () => {
    it('returns the number of quarters', () => {
      expect(maxCount('%Y Q%q', start, end)).toBe(8);
    });
    it('counts partial quarters at both ends', () => {
      expect(
        maxCount(
          '%Y Q%q',
          new Date(Date.UTC(2020, 6, 1)),
          new Date(Date.UTC(2021, 2, 31))
        )
      ).toBe(3);
    });
  });

  describe('month formats', () => {
    ['%B', '%b', '%m', '%B %Y', '%b %Y'].forEach((format) => {
      it(`returns the number of months for ${format}`, () => {
        expect(maxCount(format, start, end)).toBe(24);
      });
    });
  });

  describe('day formats', () => {
    // 2020 is a leap year.
    ['%d', '%e', '%j', '%B %d, %Y', '%m/%d/%Y', '%Y-%m-%d'].forEach(
      (format) => {
        it(`returns the number of days for ${format}`, () => {
          expect(maxCount(format, start, end)).toBe(731);
        });
      }
    );
  });

  describe('week formats', () => {
    ['%U', '%W'].forEach((format) => {
      it(`returns the number of weeks for ${format}`, () => {
        const result = maxCount(format, start, end);
        expect(result).toBeGreaterThanOrEqual(104);
        expect(result).toBeLessThanOrEqual(106);
      });
    });
  });

  describe('edge cases', () => {
    it('returns 1 for a domain of one date', () => {
      const day = new Date(Date.UTC(2020, 5, 15));
      expect(maxCount('%Y', day, day)).toBe(1);
      expect(maxCount('%B %Y', day, day)).toBe(1);
      expect(maxCount('%d', day, day)).toBe(1);
    });
    it('counts both days of a domain of two days', () => {
      const first = new Date(Date.UTC(2020, 5, 15));
      const second = new Date(Date.UTC(2020, 5, 16));
      expect(maxCount('%Y', first, second)).toBe(1);
      expect(maxCount('%B %Y', first, second)).toBe(1);
      expect(maxCount('%d', first, second)).toBe(2);
    });
    it('counts both months of a domain that crosses a month', () => {
      const first = new Date(Date.UTC(2020, 0, 31));
      const second = new Date(Date.UTC(2020, 1, 1));
      expect(maxCount('%B %Y', first, second)).toBe(2);
      expect(maxCount('%d', first, second)).toBe(2);
    });
    it('counts the leap day', () => {
      expect(
        maxCount(
          '%d',
          new Date(Date.UTC(2020, 1, 28)),
          new Date(Date.UTC(2020, 2, 1))
        )
      ).toBe(3);
    });
  });
});
