import { getScaleMismatch } from './scale-mismatch';

describe('getScaleMismatch', () => {
  describe('for an ordinal axis', () => {
    it('returns a message if the scale holds numbers', () => {
      expect(getScaleMismatch('ordinal', 'y', 'number')).toMatch(
        /^The ordinal y axis was given a scale of numbers\. The axis must match the marks' y dimension: use a quantitative y axis, or give the marks an ordinal y dimension\.$/
      );
    });
    it('returns a message if the scale holds dates', () => {
      expect(getScaleMismatch('ordinal', 'y', 'date')).toMatch(
        /^The ordinal y axis was given a scale of dates\. The axis must match the marks' y dimension: use a date y axis, or give the marks an ordinal y dimension\.$/
      );
    });
    it('returns null if the scale is ordinal', () => {
      expect(getScaleMismatch('ordinal', 'y', 'ordinal')).toBeNull();
    });
  });

  describe('for a quantitative axis', () => {
    it('returns a message if the scale is ordinal', () => {
      expect(getScaleMismatch('quantitative', 'x', 'ordinal')).toMatch(
        /^The quantitative x axis was given an ordinal scale\. The axis must match the marks' x dimension: use an ordinal x axis, or give the marks a number x dimension\.$/
      );
    });
    it('returns a message if the scale holds dates', () => {
      expect(getScaleMismatch('quantitative', 'x', 'date')).toMatch(
        /^The quantitative x axis was given a scale of dates\. The axis must match the marks' x dimension: use a date x axis, or give the marks a number x dimension\.$/
      );
    });
    it('returns null if the scale holds numbers', () => {
      expect(getScaleMismatch('quantitative', 'x', 'number')).toBeNull();
    });
  });

  describe('for a date axis', () => {
    it('returns a message if the scale is ordinal', () => {
      expect(getScaleMismatch('date', 'y', 'ordinal')).toMatch(
        /^The date y axis was given an ordinal scale\. The axis must match the marks' y dimension: use an ordinal y axis, or give the marks a date y dimension\.$/
      );
    });
    it('returns a message if the scale holds numbers', () => {
      expect(getScaleMismatch('date', 'x', 'number')).toMatch(
        /^The date x axis was given a scale of numbers\. The axis must match the marks' x dimension: use a quantitative x axis, or give the marks a date x dimension\.$/
      );
    });
    it('returns null if the scale holds dates', () => {
      expect(getScaleMismatch('date', 'x', 'date')).toBeNull();
    });
  });

  describe('for scales published without kinds', () => {
    it('returns a message that primary marks must publish kinds, for any kind of axis', () => {
      const message =
        /^The (ordinal|quantitative|date) [xy] axis was given scales without their kinds\. Primary marks must publish `kinds` with their scales: the `kind` of the dimension that each scale is made from\.$/;
      expect(getScaleMismatch('ordinal', 'x', undefined)).toMatch(message);
      expect(getScaleMismatch('quantitative', 'y', undefined)).toMatch(message);
      expect(getScaleMismatch('date', 'x', undefined)).toMatch(message);
    });
  });
});
