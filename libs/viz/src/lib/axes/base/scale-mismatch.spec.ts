import { getScaleMismatch } from './scale-mismatch';

describe('getScaleMismatch', () => {
  describe('for a categorical axis', () => {
    it('returns a message if the scale is quantitative', () => {
      expect(getScaleMismatch('categorical', 'y', 'quantitative')).toMatch(
        /^The categorical y axis was given a quantitative scale\. The axis must match the marks' y dimension: use a quantitative y axis, or give the marks a categorical y dimension\.$/
      );
    });
    it('returns a message if the scale is a date scale', () => {
      expect(getScaleMismatch('categorical', 'y', 'date')).toMatch(
        /^The categorical y axis was given a date scale\. The axis must match the marks' y dimension: use a date y axis, or give the marks a categorical y dimension\.$/
      );
    });
    it('returns null if the scale is categorical', () => {
      expect(getScaleMismatch('categorical', 'y', 'categorical')).toBeNull();
    });
  });

  describe('for a quantitative axis', () => {
    it('returns a message if the scale is categorical', () => {
      expect(getScaleMismatch('quantitative', 'x', 'categorical')).toMatch(
        /^The quantitative x axis was given a categorical scale\. The axis must match the marks' x dimension: use a categorical x axis, or give the marks a quantitative x dimension\.$/
      );
    });
    it('returns a message if the scale is a date scale', () => {
      expect(getScaleMismatch('quantitative', 'x', 'date')).toMatch(
        /^The quantitative x axis was given a date scale\. The axis must match the marks' x dimension: use a date x axis, or give the marks a quantitative x dimension\.$/
      );
    });
    it('returns null if the scale is quantitative', () => {
      expect(getScaleMismatch('quantitative', 'x', 'quantitative')).toBeNull();
    });
  });

  describe('for a date axis', () => {
    it('returns a message if the scale is categorical', () => {
      expect(getScaleMismatch('date', 'y', 'categorical')).toMatch(
        /^The date y axis was given a categorical scale\. The axis must match the marks' y dimension: use a categorical y axis, or give the marks a date y dimension\.$/
      );
    });
    it('returns a message if the scale is quantitative', () => {
      expect(getScaleMismatch('date', 'x', 'quantitative')).toMatch(
        /^The date x axis was given a quantitative scale\. The axis must match the marks' x dimension: use a quantitative x axis, or give the marks a date x dimension\.$/
      );
    });
    it('returns null if the scale is a date scale', () => {
      expect(getScaleMismatch('date', 'x', 'date')).toBeNull();
    });
  });

  describe('for scales published without kinds', () => {
    it('returns a message that primary marks must publish kinds, for any kind of axis', () => {
      const message =
        /^The (categorical|quantitative|date) [xy] axis was given scales without their kinds\. Primary marks must publish `kinds` with their scales: the `kind` of the dimension that each scale is made from\.$/;
      expect(getScaleMismatch('categorical', 'x', undefined)).toMatch(message);
      expect(getScaleMismatch('quantitative', 'y', undefined)).toMatch(message);
      expect(getScaleMismatch('date', 'x', undefined)).toMatch(message);
    });
  });
});
