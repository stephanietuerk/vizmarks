import { scaleBand, scaleLinear, scalePoint, scaleUtc } from 'd3';
import { DataValue } from '../../core/types/values';
import { getScaleMismatch } from './scale-mismatch';

describe('getScaleMismatch', () => {
  describe('for an ordinal axis', () => {
    it('returns a message if the scale has no bandwidth', () => {
      expect(getScaleMismatch('ordinal', 'y', scaleLinear())).toMatch(
        /^The ordinal y axis was given a quantitative scale\. The axis must match the marks' y dimension: use a quantitative y axis, or give the marks an ordinal y dimension\.$/
      );
    });
    it('returns null if the scale has a bandwidth', () => {
      expect(
        getScaleMismatch('ordinal', 'y', scaleBand<DataValue>())
      ).toBeNull();
      expect(
        getScaleMismatch('ordinal', 'y', scalePoint<DataValue>())
      ).toBeNull();
    });
  });

  describe('for a quantitative axis', () => {
    it('returns a message if the scale has a bandwidth', () => {
      expect(
        getScaleMismatch('quantitative', 'x', scaleBand<number>())
      ).toMatch(
        /^The quantitative x axis was given an ordinal scale\. The axis must match the marks' x dimension: use an ordinal x axis, or give the marks a quantitative x dimension\.$/
      );
    });
    it('returns null if the scale has no bandwidth', () => {
      expect(getScaleMismatch('quantitative', 'x', scaleLinear())).toBeNull();
      expect(getScaleMismatch('quantitative', 'x', scaleUtc())).toBeNull();
    });
  });
});
