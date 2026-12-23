import { requireLayoutValue } from './require-layout-value';

describe('requireLayoutValue()', () => {
  it('returns a value that exists, including 0', () => {
    expect(requireLayoutValue(0, 'transition duration')).toBe(0);
  });
  const missingValues: (null | undefined)[] = [null, undefined];
  for (const value of missingValues) {
    it(`throws an error that names the value if it is ${value}`, () => {
      expect(() => requireLayoutValue(value, 'margin')).toThrowError(
        'The margin of the chart was read before the chart had initialized.'
      );
    });
  }
});
