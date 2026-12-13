import { scaleLinear } from 'd3';
import { NumberValue } from '../core/types/values';
import { NumberVisualValueSpec } from './continuous-quantitative/number-visual-value/number-visual-value-spec';
import { OrdinalVisualValueSpec } from './ordinal/ordinal-visual-value/ordinal-visual-value-spec';
import { getVisualValue, resolveVisualValue } from './visual-value';

type Datum = { amount?: NumberValue; name: string };

const data: Datum[] = [
  { amount: 0, name: 'a' },
  { amount: 10, name: 'b' },
  { amount: null, name: 'a' },
  { name: 'b' },
];

const ordinalSpec: OrdinalVisualValueSpec<Datum, string, number> = {
  kind: 'ordinal',
  valueAccessor: (d) => d.name,
  formatFunction: undefined,
  domain: undefined,
  range: [1, 2],
  scale: undefined,
};

const numberSpec: NumberVisualValueSpec<Datum, number> = {
  kind: 'number',
  valueAccessor: (d) => d.amount,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  includeZeroInDomain: false,
  range: [5, 25],
  scale: undefined,
  scaleFn: () => scaleLinear(),
};

describe('resolveVisualValue()', () => {
  it('resolves an ordinal or a number dimension according to its kind', () => {
    const ordinal = resolveVisualValue(ordinalSpec, data, 'Radius');
    expect(ordinal.kind).toBe('ordinal');
    expect(ordinal.domain).toEqual(['a', 'b']);
    const number = resolveVisualValue(numberSpec, data, 'Radius');
    expect(number.kind).toBe('number');
    expect(number.domain).toEqual([0, 10]);
  });

  it('throws an error that names the dimension if there is no range or scale', () => {
    [ordinalSpec, numberSpec].forEach((spec) => {
      expect(() =>
        resolveVisualValue({ ...spec, range: undefined }, data, 'Radius')
      ).toThrowError(
        'Radius Dimension: Either a range or a scale must be provided.'
      );
    });
  });
});

describe('getVisualValue()', () => {
  it('returns the visual value of the category of a row', () => {
    const dimension = resolveVisualValue(ordinalSpec, data, 'Radius');
    expect(data.map((_, i) => getVisualValue(dimension, i))).toEqual([
      1, 2, 1, 2,
    ]);
  });

  it('returns the visual value of the number of a row, or undefined if it has none', () => {
    const dimension = resolveVisualValue(numberSpec, data, 'Radius');
    expect(data.map((_, i) => getVisualValue(dimension, i))).toEqual([
      5,
      25,
      undefined,
      undefined,
    ]);
  });
});
