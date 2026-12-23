import {
  interpolateLab,
  interpolateRgb,
  scaleLinear,
  scaleLog,
  scalePow,
  scaleSqrt,
} from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { NoBinsAttributeDataDimensionBuilder } from './no-bins-builder';
import { NoBinsScaleFactory, NoBinsSpec, resolveNoBins } from './no-bins-spec';

const spec: NoBinsSpec<NumberValue> = {
  binType: BinStrategy.none,
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  interpolator: interpolateRgb,
  nullColor: 'gray',
  range: ['black', 'white'],
  scale: () => scaleLinear<string>(),
};

describe('resolveNoBins()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [3, null, 1, undefined];
    expect(resolveNoBins(spec, data).values).toEqual(data);
  });

  describe('domain', () => {
    it('is the [min, max] of the values, and ignores missing values', () => {
      expect(resolveNoBins(spec, [3, null, 5, NaN, 2]).domain).toEqual([2, 5]);
    });
    it("is the [min, max] of the user's domain if set", () => {
      expect(resolveNoBins({ ...spec, domain: [9, 1] }, [3, 5]).domain).toEqual(
        [1, 9]
      );
    });
    it('is [0, 0] if there are no numbers', () => {
      expect(resolveNoBins(spec, [null, undefined]).domain).toEqual([0, 0]);
      expect(resolveNoBins(spec, []).domain).toEqual([0, 0]);
    });
  });

  it("keeps the spec's range", () => {
    expect(resolveNoBins(spec, [0, 1]).range).toEqual(['black', 'white']);
  });

  describe('fillAt()', () => {
    it("interpolates between the range colors with the spec's interpolator", () => {
      const { fillAt } = resolveNoBins(spec, [0, 5, 10]);
      expect([0, 1, 2].map(fillAt)).toEqual([
        'rgb(0, 0, 0)',
        'rgb(128, 128, 128)',
        'rgb(255, 255, 255)',
      ]);
    });
    it("uses the spec's scale function", () => {
      const { fillAt } = resolveNoBins(
        { ...spec, scale: () => scaleSqrt<string>() },
        [0, 25, 100]
      );
      expect(fillAt(1)).toBe('rgb(128, 128, 128)');
    });
    it("accepts each of D3's linear, power, square root and log scales", () => {
      const scales: [string, NoBinsScaleFactory, number][] = [
        ['linear', () => scaleLinear<string>(), 50.5],
        ['power', () => scalePow<string>().exponent(2), Math.sqrt(5000.5)],
        ['square root', () => scaleSqrt<string>(), 30.25],
        ['log', () => scaleLog<string>(), 10],
      ];
      scales.forEach(([name, scale, middle]) => {
        const { fillAt } = resolveNoBins({ ...spec, scale }, [1, middle, 100]);
        expect([0, 1, 2].map(fillAt))
          .withContext(name)
          .toEqual([
            'rgb(0, 0, 0)',
            'rgb(128, 128, 128)',
            'rgb(255, 255, 255)',
          ]);
      });
    });
    it('gives a missing value nullColor with a scale that is not linear', () => {
      const scale = () => scaleSqrt<string>();
      expect(resolveNoBins({ ...spec, scale }, [null, 1]).fillAt(0)).toBe(
        spec.nullColor
      );
    });
    it('uses only the first two colors of a longer range', () => {
      const { fillAt } = resolveNoBins(
        { ...spec, range: ['black', 'white', 'red'] },
        [0, 10]
      );
      expect([0, 1].map(fillAt)).toEqual([
        'rgb(0, 0, 0)',
        'rgb(255, 255, 255)',
      ]);
    });
    it('gives every value the color of a range with one color', () => {
      const { fillAt } = resolveNoBins({ ...spec, range: ['red'] }, [0, 5, 10]);
      expect([0, 1, 2].map(fillAt)).toEqual([
        'rgb(255, 0, 0)',
        'rgb(255, 0, 0)',
        'rgb(255, 0, 0)',
      ]);
    });
    it('returns nullColor for a row with no value', () => {
      const { fillAt } = resolveNoBins(spec, [null, 1, undefined, 2, NaN]);
      expect([0, 2, 4].map(fillAt)).toEqual(['gray', 'gray', 'gray']);
    });
  });

  describe('displayValueAt() and formatValue()', () => {
    it('use formatSpecifier', () => {
      const { displayValueAt, formatValue } = resolveNoBins(
        { ...spec, formatSpecifier: '.1f' },
        [1.25, null]
      );
      expect([0, 1].map(displayValueAt)).toEqual(['1.3', undefined]);
      expect(formatValue(2)).toBe('2.0');
    });
    it('return the number as text if there is no formatSpecifier', () => {
      const { displayValueAt, formatValue } = resolveNoBins(spec, [1.25, null]);
      expect([0, 1].map(displayValueAt)).toEqual(['1.25', undefined]);
      expect(formatValue(2)).toBe('2');
    });
    it('only displayValueAt uses formatFunction', () => {
      const { displayValueAt, formatValue } = resolveNoBins(
        { ...spec, formatSpecifier: '.1f', formatFunction: (d) => `${d} cm` },
        [1.25, null]
      );
      expect([0, 1].map(displayValueAt)).toEqual(['1.25 cm', 'null cm']);
      expect(formatValue(2)).toBe('2.0');
    });
  });
});

describe('NoBinsAttributeDataDimensionBuilder _build()', () => {
  const valueAccessor = (d: number) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scale = () => scaleSqrt<string>();
    expect(
      new NoBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .domain([1, 2])
        .formatFunction(formatFunction)
        .formatSpecifier('.1f')
        .interpolator(interpolateRgb)
        .nullColor('gray')
        .range(['red', 'blue'])
        .scale(scale)
        ._build()
    ).toEqual({
      binType: BinStrategy.none,
      domain: [1, 2],
      formatFunction,
      formatSpecifier: '.1f',
      interpolator: interpolateRgb,
      nullColor: 'gray',
      range: ['red', 'blue'],
      scale,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    expect(
      new NoBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        ._build()
    ).toEqual({
      binType: BinStrategy.none,
      domain: undefined,
      formatFunction: undefined,
      formatSpecifier: undefined,
      interpolator: interpolateLab,
      nullColor: 'whitesmoke',
      range: ['white', 'slategray'],
      scale: scaleLinear,
      valueAccessor,
    });
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new NoBinsAttributeDataDimensionBuilder<number>()._build()
    ).toThrowError(/^No Bins Dimension: valueAccessor is required/);
  });
});
