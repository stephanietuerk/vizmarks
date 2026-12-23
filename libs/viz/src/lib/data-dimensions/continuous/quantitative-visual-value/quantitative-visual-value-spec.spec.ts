import { scaleLinear, scaleSqrt } from 'd3';
import { NumberValue } from '../../../core/types/values';
import { QuantitativeVisualValueDimensionBuilder } from './quantitative-visual-value-builder';
import {
  QuantitativeVisualValueSpec,
  resolveQuantitativeVisualValue,
} from './quantitative-visual-value-spec';

const spec: QuantitativeVisualValueSpec<NumberValue, number> = {
  kind: 'quantitative',
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  includeZeroInDomain: false,
  range: [0, 100],
  scale: undefined,
  scaleFn: () => scaleLinear(),
};

describe('resolveQuantitativeVisualValue()', () => {
  it("sets kind to 'quantitative'", () => {
    expect(resolveQuantitativeVisualValue(spec, [], 'Radius').kind).toBe(
      'quantitative'
    );
  });

  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [3, null, 1, undefined];
    expect(resolveQuantitativeVisualValue(spec, data, 'Radius').values).toEqual(
      data
    );
  });

  describe('domain', () => {
    it('is the [min, max] of the values, and ignores missing values', () => {
      expect(
        resolveQuantitativeVisualValue(spec, [3, null, 5, 2], 'Radius').domain
      ).toEqual([2, 5]);
    });
    it("is the user's domain if set", () => {
      expect(
        resolveQuantitativeVisualValue(
          { ...spec, domain: [9, 1] },
          [3, 5],
          'Radius'
        ).domain
      ).toEqual([9, 1]);
    });
    it('is [0, 0] if there are no numeric values', () => {
      expect(
        resolveQuantitativeVisualValue(spec, [null, undefined], 'Radius').domain
      ).toEqual([0, 0]);
    });
    it('is extended to zero if includeZeroInDomain is true', () => {
      const zeroSpec = { ...spec, includeZeroInDomain: true };
      expect(
        resolveQuantitativeVisualValue(zeroSpec, [3, 5], 'Radius').domain
      ).toEqual([0, 5]);
      expect(
        resolveQuantitativeVisualValue(
          { ...zeroSpec, domain: [2, 4] },
          [],
          'Radius'
        ).domain
      ).toEqual([0, 4]);
    });
  });

  describe('scale()', () => {
    it("maps the domain to the range with the spec's scale function", () => {
      const { scale } = resolveQuantitativeVisualValue(
        { ...spec, domain: [0, 100], scaleFn: () => scaleSqrt() },
        [],
        'Radius'
      );
      expect(scale(25)).toBeCloseTo(50);
    });
    it('interpolates a range of colors', () => {
      const colorSpec: QuantitativeVisualValueSpec<NumberValue, string> = {
        ...spec,
        range: ['#000000', '#ffffff'],
        scale: undefined,
        scaleFn: () => scaleLinear<string>(),
      };
      const { scale } = resolveQuantitativeVisualValue(
        colorSpec,
        [0, 1],
        'Fill'
      );
      expect([0, 1].map(scale)).toEqual(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']);
    });
    it("is the user's scale if set, even with a range", () => {
      const { scale } = resolveQuantitativeVisualValue(
        { ...spec, scale: (value) => Number(value) * 2 },
        [1, 5],
        'Radius'
      );
      expect(scale(4)).toBe(8);
    });
    it('returns undefined for a missing value if the scale sets no unknown', () => {
      const { scale } = resolveQuantitativeVisualValue(spec, [1, 5], 'Radius');
      expect([null, undefined].map(scale)).toEqual([undefined, undefined]);
    });
    it("returns the scale function's unknown for a missing value", () => {
      const colorSpec: QuantitativeVisualValueSpec<NumberValue, string> = {
        ...spec,
        range: ['red', 'blue'],
        scale: undefined,
        scaleFn: () => scaleLinear<string>().unknown('gray'),
      };
      const { scale } = resolveQuantitativeVisualValue(
        colorSpec,
        [1, 5],
        'Fill'
      );
      expect([null, undefined].map(scale)).toEqual(['gray', 'gray']);
      expect(scale(1)).toBe('rgb(255, 0, 0)');
    });
    it("passes a missing value to the user's scale", () => {
      const userScale = (value: NumberValue) => (value === null ? -1 : 1);
      const { scale } = resolveQuantitativeVisualValue(
        { ...spec, scale: userScale },
        [1, 5],
        'Radius'
      );
      expect([null, 3].map(scale)).toEqual([-1, 1]);
    });
    it('throws an error that names the dimension if there is no range or scale', () => {
      expect(() =>
        resolveQuantitativeVisualValue(
          { ...spec, range: undefined },
          [1],
          'Radius'
        )
      ).toThrowError(
        'Radius Dimension: Either a range or a scale must be provided.'
      );
    });
  });
});

describe('QuantitativeVisualValueDimensionBuilder _build()', () => {
  const valueAccessor = (d: number) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scale = (d: NumberValue) => d ?? undefined;
    const scaleFn = () => scaleSqrt();
    expect(
      new QuantitativeVisualValueDimensionBuilder<number, number>()
        .valueAccessor(valueAccessor)
        .domain([1, 2])
        .formatFunction(formatFunction)
        .formatSpecifier('.1f')
        .includeZeroInDomain(true)
        .range([3, 4])
        .scale(scale)
        .scaleFn(scaleFn)
        ._build('Radius')
    ).toEqual({
      kind: 'quantitative',
      domain: [1, 2],
      formatFunction,
      formatSpecifier: '.1f',
      includeZeroInDomain: true,
      range: [3, 4],
      scale,
      scaleFn,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    const { domain, formatSpecifier, includeZeroInDomain, scale, scaleFn } =
      new QuantitativeVisualValueDimensionBuilder<number, number>()
        .valueAccessor(valueAccessor)
        .range([3, 4])
        ._build('Radius');
    expect([domain, formatSpecifier, scale]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(includeZeroInDomain).toBeFalse();
    expect(scaleFn().domain([0, 1]).range([0, 10])(0.5)).toBe(5);
  });
  it('returns the default scale function if the user has unset scaleFn with null', () => {
    const { scaleFn } = new QuantitativeVisualValueDimensionBuilder<
      number,
      number
    >()
      .valueAccessor(valueAccessor)
      .range([0, 100])
      .scaleFn(() => scaleSqrt())
      .scaleFn(null)
      ._build('Radius');
    expect(scaleFn().domain([0, 10]).range([0, 100])(5)).toBe(50);
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new QuantitativeVisualValueDimensionBuilder<number, number>()
        .range([3, 4])
        ._build('Radius')
    ).toThrowError(/^Radius Dimension: valueAccessor is required/);
  });
  it('throws if there is no range or scale', () => {
    expect(() =>
      new QuantitativeVisualValueDimensionBuilder<number, number>()
        .valueAccessor(valueAccessor)
        ._build('Radius')
    ).toThrowError(
      'Radius Dimension: Either a range or a scale must be provided.'
    );
  });
});
