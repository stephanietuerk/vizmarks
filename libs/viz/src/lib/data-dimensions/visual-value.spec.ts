import { scaleLinear } from 'd3';
import { NumberValue } from '../core/types/values';
import { QuantitativeVisualValueSpec } from './continuous/quantitative-visual-value/quantitative-visual-value-spec';
import { CategoricalVisualValueSpec } from './categorical/categorical-visual-value/categorical-visual-value-spec';
import { getVisualValue, resolveVisualValue } from './visual-value';

type Datum = { amount?: NumberValue; name: string };

const data: Datum[] = [
  { amount: 0, name: 'a' },
  { amount: 10, name: 'b' },
  { amount: null, name: 'a' },
  { name: 'b' },
];

const categoricalSpec: CategoricalVisualValueSpec<Datum, string, number> = {
  kind: 'categorical',
  valueAccessor: (d) => d.name,
  formatFunction: undefined,
  domain: undefined,
  range: [1, 2],
  scale: undefined,
};

const quantitativeSpec: QuantitativeVisualValueSpec<Datum, number> = {
  kind: 'quantitative',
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
  it('resolves a categorical or a quantitative dimension according to its kind', () => {
    const categorical = resolveVisualValue(categoricalSpec, data, 'Radius');
    expect(categorical.kind).toBe('categorical');
    expect(categorical.domain).toEqual(['a', 'b']);
    const quantitative = resolveVisualValue(quantitativeSpec, data, 'Radius');
    expect(quantitative.kind).toBe('quantitative');
    expect(quantitative.domain).toEqual([0, 10]);
  });

  it('throws an error that names the dimension if there is no range or scale', () => {
    [categoricalSpec, quantitativeSpec].forEach((spec) => {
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
    const dimension = resolveVisualValue(categoricalSpec, data, 'Radius');
    expect(data.map((_, i) => getVisualValue(dimension, i))).toEqual([
      1, 2, 1, 2,
    ]);
  });

  it('returns the visual value of the number of a row, or undefined if it has none', () => {
    const dimension = resolveVisualValue(quantitativeSpec, data, 'Radius');
    expect(data.map((_, i) => getVisualValue(dimension, i))).toEqual([
      5,
      25,
      undefined,
      undefined,
    ]);
  });
});
