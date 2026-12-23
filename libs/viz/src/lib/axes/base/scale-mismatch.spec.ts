import { getScaleMismatch } from './scale-mismatch';

describe('getScaleMismatch', () => {
  describe('for an ordinal axis', () => {
    it('returns a message if the scale holds numbers', () => {
      expect(getScaleMismatch('ordinal', 'y', 'number')).toMatch(
        /^The ordinal y axis was given a quantitative scale of numbers\. The axis must match the marks' y dimension: use a quantitative y axis, or give the marks an ordinal y dimension\.$/
      );
    });
    it('returns a message if the scale holds dates', () => {
      expect(getScaleMismatch('ordinal', 'y', 'date')).toMatch(
        /^The ordinal y axis was given a quantitative scale of dates\. The axis must match the marks' y dimension: use a quantitative y axis, or give the marks an ordinal y dimension\.$/
      );
    });
    it('returns null if the scale is ordinal', () => {
      expect(getScaleMismatch('ordinal', 'y', 'ordinal')).toBeNull();
    });
  });

  describe('for a quantitative axis', () => {
    it('returns a message if the scale is ordinal', () => {
      expect(getScaleMismatch('quantitative', 'x', 'ordinal')).toMatch(
        /^The quantitative x axis was given an ordinal scale\. The axis must match the marks' x dimension: use an ordinal x axis, or give the marks a quantitative x dimension\.$/
      );
    });
    it('returns null if the scale holds numbers or dates', () => {
      expect(getScaleMismatch('quantitative', 'x', 'number')).toBeNull();
      expect(getScaleMismatch('quantitative', 'x', 'date')).toBeNull();
    });
  });

  describe('for scales published without kinds', () => {
    it('returns a message that primary marks must publish kinds, for either kind of axis', () => {
      const message =
        /^The (ordinal|quantitative) [xy] axis was given scales without their kinds\. Primary marks must publish `kinds` with their scales: the `kind` of the dimension that each scale is made from\.$/;
      expect(getScaleMismatch('ordinal', 'x', undefined)).toMatch(message);
      expect(getScaleMismatch('quantitative', 'y', undefined)).toMatch(message);
    });
  });
});
