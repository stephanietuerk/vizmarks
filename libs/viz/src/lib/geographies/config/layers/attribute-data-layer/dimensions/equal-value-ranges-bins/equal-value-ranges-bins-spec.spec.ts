import { interpolateLab, interpolateRgb, scaleQuantize } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { EqualValueRangesBinsBuilder } from './equal-value-ranges-bins-builder';
import {
  EqualValueRangesBinsSpec,
  resolveEqualValueRangesBins,
} from './equal-value-ranges-bins-spec';

const spec: EqualValueRangesBinsSpec<NumberValue> = {
  binType: BinStrategy.equalValueRanges,
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  interpolator: interpolateRgb,
  nullColor: 'gray',
  numBins: 4,
  range: ['red', 'blue', 'yellow', 'green'],
  scale: () => scaleQuantize<string>(),
};

describe('resolveEqualValueRangesBins()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [3, null, 1, undefined];
    expect(resolveEqualValueRangesBins(spec, data).values).toEqual(data);
  });

  describe('domain and numBins', () => {
    it('are the [min, max] of the values and the number the user set', () => {
      const { domain, numBins } = resolveEqualValueRangesBins(spec, [
        3,
        null,
        5,
        2,
      ]);
      expect(domain).toEqual([2, 5]);
      expect(numBins).toBe(4);
    });
    it("use the [min, max] of the user's domain if set", () => {
      expect(
        resolveEqualValueRangesBins({ ...spec, domain: [9, 1] }, [3]).domain
      ).toEqual([1, 9]);
    });
    it('are one bin per integer if values are formatted as integers and there are fewer integers than bins', () => {
      const { domain, numBins, range, fillAt } = resolveEqualValueRangesBins(
        { ...spec, formatSpecifier: ',.0f' },
        [0.6, 2, 3.4]
      );
      expect(domain).toEqual([1, 4]);
      expect(numBins).toBe(3);
      expect(range.length).toBe(3);
      expect([0, 1, 2].map(fillAt)).toEqual([
        'rgb(255, 0, 0)',
        'rgb(0, 0, 255)',
        'rgb(255, 255, 0)',
      ]);
    });
    it('count every integer in a domain that includes zero', () => {
      const { domain, numBins } = resolveEqualValueRangesBins(
        { ...spec, formatSpecifier: '.0f' },
        [-1, 1]
      );
      expect(domain).toEqual([-1, 2]);
      expect(numBins).toBe(3);
    });
    it("round the user's domain if there are fewer integers than bins", () => {
      const { domain, numBins } = resolveEqualValueRangesBins(
        { ...spec, domain: [1.4, 3.6], numBins: 5, formatSpecifier: '.0f' },
        [0, 10]
      );
      expect(domain).toEqual([1, 5]);
      expect(numBins).toBe(4);
    });
    it('are one bin, with all the colors of the spec, if there is one integer', () => {
      const { domain, numBins, range } = resolveEqualValueRangesBins(
        { ...spec, formatSpecifier: '.0f' },
        [4, 4, 4]
      );
      expect(domain).toEqual([4, 5]);
      expect(numBins).toBe(1);
      expect(range).toEqual(spec.range);
    });
    it('are not changed for integers if there are as many integers as bins', () => {
      const { domain, numBins } = resolveEqualValueRangesBins(
        { ...spec, formatSpecifier: '.0f' },
        [0.6, 4.4]
      );
      expect(domain).toEqual([0.6, 4.4]);
      expect(numBins).toBe(4);
    });
    it('are not changed if values are not formatted as integers', () => {
      const { domain, numBins } = resolveEqualValueRangesBins(
        { ...spec, formatSpecifier: '.1f' },
        [1, 2]
      );
      expect(domain).toEqual([1, 2]);
      expect(numBins).toBe(4);
    });
    it('are [0, 0] and the number the user set if there are no numbers', () => {
      for (const formatSpecifier of [undefined, '.0f']) {
        const { domain, numBins } = resolveEqualValueRangesBins(
          { ...spec, formatSpecifier },
          [null, undefined]
        );
        expect(domain).toEqual([0, 0]);
        expect(numBins).toBe(4);
      }
    });
  });

  describe('range', () => {
    it("is the spec's range if it has one color per bin", () => {
      expect(resolveEqualValueRangesBins(spec, [0, 1]).range).toEqual(
        spec.range
      );
    });
    it('is interpolated if there are fewer colors than bins', () => {
      expect(
        resolveEqualValueRangesBins(
          { ...spec, numBins: 3, range: ['black', 'white'] },
          [0, 1]
        ).range
      ).toEqual(['rgb(0, 0, 0)', 'rgb(128, 128, 128)', 'rgb(255, 255, 255)']);
    });
    it('has the first colors if there are more colors than bins', () => {
      expect(
        resolveEqualValueRangesBins({ ...spec, numBins: 2 }, [0, 1]).range
      ).toEqual(['rgb(255, 0, 0)', 'rgb(0, 0, 255)']);
    });
    it("is the spec's range if there is one bin", () => {
      expect(
        resolveEqualValueRangesBins({ ...spec, numBins: 1 }, [0, 1]).range
      ).toEqual(spec.range);
    });
  });

  describe('fillAt()', () => {
    it('returns the color of the bin of the row', () => {
      const { fillAt } = resolveEqualValueRangesBins(spec, [0, 2, 4, 6, 8]);
      expect([0, 1, 2, 3, 4].map(fillAt)).toEqual([
        'red',
        'blue',
        'yellow',
        'green',
        'green',
      ]);
    });
    it('returns nullColor for a row with no value', () => {
      const { fillAt } = resolveEqualValueRangesBins(spec, [null, 1, NaN]);
      expect([0, 2, 9].map(fillAt)).toEqual(['gray', 'gray', 'gray']);
    });
  });

  it('displayValueAt() formats the value, and returns undefined if there is none', () => {
    const { displayValueAt } = resolveEqualValueRangesBins(
      { ...spec, formatSpecifier: '.2f' },
      [1, null]
    );
    expect([0, 1].map(displayValueAt)).toEqual(['1.00', undefined]);
  });
});

describe('EqualValueRangesBinsBuilder _build()', () => {
  const valueAccessor = (d: number) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scale = () => scaleQuantize<string>();
    expect(
      new EqualValueRangesBinsBuilder<number>()
        .valueAccessor(valueAccessor)
        .domain([1, 2])
        .formatFunction(formatFunction)
        .formatSpecifier('.1f')
        .interpolator(interpolateRgb)
        .nullColor('gray')
        .numBins(5)
        .range(['red', 'blue'])
        .scale(scale)
        ._build()
    ).toEqual({
      binType: BinStrategy.equalValueRanges,
      domain: [1, 2],
      formatFunction,
      formatSpecifier: '.1f',
      interpolator: interpolateRgb,
      nullColor: 'gray',
      numBins: 5,
      range: ['red', 'blue'],
      scale,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    expect(
      new EqualValueRangesBinsBuilder<number>()
        .valueAccessor(valueAccessor)
        ._build()
    ).toEqual({
      binType: BinStrategy.equalValueRanges,
      domain: undefined,
      formatFunction: undefined,
      formatSpecifier: undefined,
      interpolator: interpolateLab,
      nullColor: 'whitesmoke',
      numBins: 3,
      range: ['white', 'pink', 'red'],
      scale: scaleQuantize,
      valueAccessor,
    });
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new EqualValueRangesBinsBuilder<number>()._build()
    ).toThrowError(
      /^Equal Value Ranges Bins Dimension: valueAccessor is required/
    );
  });
});
