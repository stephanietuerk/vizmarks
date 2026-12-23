import { TickFormat } from '../ticks/format-tick';
import { getMaxCountForFormat, getTickCount } from './tick-count';

function countOf(
  count: number | undefined,
  format: TickFormat<number>,
  domain: readonly number[],
  length = 400
): number {
  return getTickCount({ count, spacing: 40 }, length, format, domain);
}

describe('getTickCount', () => {
  describe('without a count in the config', () => {
    it('divides the length by the tick spacing', () => {
      expect(countOf(undefined, ',.0f', [0, 1000], 500)).toBe(12);
      expect(countOf(undefined, ',.0f', [0, 1000], 250)).toBe(6);
    });
    it('returns at least 1', () => {
      expect(countOf(undefined, ',.0f', [0, 1000], 10)).toBe(1);
    });
  });

  describe('with a count in the config', () => {
    it('returns the count', () => {
      expect(countOf(17, ',.0f', [0, 1000], 500)).toBe(17);
    });
    it('returns the count unchanged if the format is a function', () => {
      expect(countOf(8.4, (d) => String(d), [0, 0.5])).toBe(8.4);
    });
    it('rounds the count if the format is a string', () => {
      expect(countOf(8.4, ',.0f', [0, 1000])).toBe(8);
    });
  });

  describe('with a number format', () => {
    it('keeps the count if the format has no period', () => {
      expect(countOf(8, '0f', [0, 0.5])).toBe(8);
    });
    it('keeps the count if the format can show that many labels', () => {
      expect(countOf(8, ',.0f', [0, 10])).toBe(8);
    });
    it('limits the count to the number of labels the format can show', () => {
      expect(countOf(20, ',.0f', [0, 10])).toBe(10);
    });
    it('does not read a number of significant digits as a number of decimal places', () => {
      expect(countOf(10, '.2s', [0, 0.004])).toBe(10);
    });
    it('reads a number of decimal places that has two digits', () => {
      expect(countOf(10, '.10f', [0, 0.0000001])).toBe(10);
    });
    it('returns 1 if the domain is smaller than half of the smallest step the format can show', () => {
      expect(countOf(10, ',.1f', [0, 0.04])).toBe(1);
      expect(countOf(10, '.0f', [0, 0.4])).toBe(1);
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
});
