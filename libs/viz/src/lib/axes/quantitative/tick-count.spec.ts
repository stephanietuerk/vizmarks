import { AxisTimeInterval, timeMonth } from 'd3';
import { ContinuousValue } from '../../core/types/values';
import { TickFormat } from '../ticks/format-tick';
import { getMaxCountForFormat, getTickCount } from './tick-count';

const TWO_YEARS: readonly Date[] = [
  new Date(Date.UTC(2020, 0, 1)),
  new Date(Date.UTC(2021, 11, 31)),
];

function countOf<Tick extends ContinuousValue>(
  count: number | AxisTimeInterval | undefined,
  format: TickFormat<Tick>,
  domain: readonly Tick[],
  length = 400
): number | AxisTimeInterval {
  return getTickCount({ count, spacing: 40 }, length, format, domain);
}

function maxCount(format: string, start: Date, end: Date): number | null {
  return getMaxCountForFormat(format, [start, end]);
}

describe('getTickCount', () => {
  describe('without a count in the config', () => {
    it('divides the length by the tick spacing', () => {
      expect(countOf<number>(undefined, ',.0f', [0, 1000], 500)).toBe(12);
      expect(countOf<number>(undefined, ',.0f', [0, 1000], 250)).toBe(6);
    });
    it('returns at least 1', () => {
      expect(countOf<number>(undefined, ',.0f', [0, 1000], 10)).toBe(1);
    });
  });

  describe('with a count in the config', () => {
    it('returns the count', () => {
      expect(countOf<number>(17, ',.0f', [0, 1000], 500)).toBe(17);
    });
    it('returns a time interval unchanged', () => {
      expect(countOf<Date>(timeMonth, '%Y', TWO_YEARS)).toBe(timeMonth);
      expect(countOf<number>(timeMonth, ',.0f', [0, 0.5])).toBe(timeMonth);
    });
    it('returns the count unchanged if the format is a function', () => {
      expect(countOf<number>(8.4, (d) => String(d), [0, 0.5])).toBe(8.4);
    });
    it('rounds the count if the format is a string', () => {
      expect(countOf<number>(8.4, ',.0f', [0, 1000])).toBe(8);
    });
  });

  describe('with a date format', () => {
    it('limits the count to the number of labels the format can show', () => {
      expect(countOf<Date>(8, '%Y', TWO_YEARS)).toBe(2);
    });
    it('keeps a count that is smaller than that number', () => {
      expect(countOf<Date>(8, '%B', TWO_YEARS)).toBe(8);
    });
    it('keeps the count if the format is not recognized', () => {
      expect(countOf<Date>(8, '%Y-%m-%d %H:%M', TWO_YEARS)).toBe(8);
    });
    it('does not read a period in a date format as a number of decimal places', () => {
      expect(countOf<Date>(10, '%d.%m.%Y', TWO_YEARS)).toBe(10);
    });
  });

  describe('with a number format', () => {
    it('keeps the count if the format has no period', () => {
      expect(countOf<number>(8, '0f', [0, 0.5])).toBe(8);
    });
    it('keeps the count if the format can show that many labels', () => {
      expect(countOf<number>(8, ',.0f', [0, 10])).toBe(8);
    });
    it('limits the count to the number of labels the format can show', () => {
      expect(countOf<number>(20, ',.0f', [0, 10])).toBe(10);
    });
    it('does not read a number of significant digits as a number of decimal places', () => {
      expect(countOf<number>(10, '.2s', [0, 0.004])).toBe(10);
    });
    it('reads a number of decimal places that has two digits', () => {
      expect(countOf<number>(10, '.10f', [0, 0.0000001])).toBe(10);
    });
    it('returns 1 if the domain is smaller than half of the smallest step the format can show', () => {
      expect(countOf<number>(10, ',.1f', [0, 0.04])).toBe(1);
      expect(countOf<number>(10, '.0f', [0, 0.4])).toBe(1);
    });
  });
});

describe('getMaxCountForFormat', () => {
  describe('for numbers', () => {
    it('returns the number of steps of the format in the domain', () => {
      expect(getMaxCountForFormat(',.0f', [0, 20])).toBe(20);
      expect(getMaxCountForFormat(',.0f', [0, 5])).toBe(5);
    });
    it('returns 1 if the first possible tick is greater than the end of the domain', () => {
      expect(getMaxCountForFormat(',.0f', [0, 0.5])).toBe(1);
    });
    it('counts steps of the decimal places of a fixed format', () => {
      expect(getMaxCountForFormat(',.1f', [0, 5])).toBe(50);
    });
    it('counts steps of the decimal places of a percent format', () => {
      expect(getMaxCountForFormat('.0%', [0, 5])).toBe(500);
    });
    it('returns null for a format without a period', () => {
      expect(getMaxCountForFormat(',d', [0, 5])).toBeNull();
    });
    it('returns null for a format whose precision is not a number of decimal places', () => {
      expect(getMaxCountForFormat('.2s', [0, 5])).toBeNull();
    });
  });

  describe('for dates', () => {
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
});
