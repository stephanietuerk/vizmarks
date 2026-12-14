import { interpolateLab, interpolateRgb, scaleQuantile } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { EqualFrequenciesAttributeDataDimensionBuilder } from './equal-frequencies-bins-builder';
import {
  EqualFrequenciesBinsSpec,
  resolveEqualFrequenciesBins,
} from './equal-frequencies-bins-spec';

const spec: EqualFrequenciesBinsSpec<NumberValue> = {
  binType: BinStrategy.equalFrequencies,
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: undefined,
  interpolator: interpolateRgb,
  nullColor: 'gray',
  numBins: 2,
  range: ['red', 'blue'],
  scale: () => scaleQuantile<string>(),
};

describe('resolveEqualFrequenciesBins()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [3, null, 1, undefined];
    expect(resolveEqualFrequenciesBins(spec, data).values).toEqual(data);
  });

  it("returns the spec's numBins", () => {
    expect(resolveEqualFrequenciesBins(spec, [1]).numBins).toBe(2);
  });

  it('gives each bin the same number of values', () => {
    const { fillAt } = resolveEqualFrequenciesBins(spec, [100, 1, 60, 0, 4, 2]);
    expect([0, 1, 2, 3, 4, 5].map(fillAt)).toEqual([
      'blue',
      'red',
      'blue',
      'red',
      'blue',
      'red',
    ]);
  });

  describe('range', () => {
    it("is the spec's range if it has one color per bin, or if there is one bin", () => {
      expect(resolveEqualFrequenciesBins(spec, [1]).range).toEqual(spec.range);
      expect(
        resolveEqualFrequenciesBins({ ...spec, numBins: 1 }, [1]).range
      ).toEqual(spec.range);
    });
    it('has one color per bin if there are fewer or more colors than bins', () => {
      expect(
        resolveEqualFrequenciesBins(
          { ...spec, numBins: 3, range: ['black', 'white'] },
          [1]
        ).range
      ).toEqual(['rgb(0, 0, 0)', 'rgb(128, 128, 128)', 'rgb(255, 255, 255)']);
      expect(
        resolveEqualFrequenciesBins(
          { ...spec, range: ['red', 'blue', 'green'] },
          [1]
        ).range
      ).toEqual(['rgb(255, 0, 0)', 'rgb(0, 0, 255)']);
    });
  });

  it('ignores missing values in the bins and gives their rows nullColor', () => {
    const { fillAt, scale } = resolveEqualFrequenciesBins(spec, [
      null,
      1,
      2,
      undefined,
      NaN,
    ]);
    expect(scale.domain()).toEqual([1, 2]);
    expect([0, 1, 2, 3, 4].map(fillAt)).toEqual([
      'gray',
      'red',
      'blue',
      'gray',
      'gray',
    ]);
  });

  it('displayValueAt() formats the value, and returns undefined if there is none', () => {
    const { displayValueAt } = resolveEqualFrequenciesBins(
      { ...spec, formatSpecifier: '.2f' },
      [1, null]
    );
    expect([0, 1].map(displayValueAt)).toEqual(['1.00', undefined]);
  });
});

describe('EqualFrequenciesAttributeDataDimensionBuilder _buildSpec()', () => {
  const valueAccessor = (d: number) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scale = () => scaleQuantile<string>();
    expect(
      new EqualFrequenciesAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .formatFunction(formatFunction)
        .formatSpecifier('.1f')
        .interpolator(interpolateRgb)
        .nullColor('gray')
        .numBins(5)
        .range(['red', 'blue'])
        .scale(scale)
        ._buildSpec()
    ).toEqual({
      binType: BinStrategy.equalFrequencies,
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
      new EqualFrequenciesAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        ._buildSpec()
    ).toEqual({
      binType: BinStrategy.equalFrequencies,
      formatFunction: undefined,
      formatSpecifier: undefined,
      interpolator: interpolateLab,
      nullColor: 'whitesmoke',
      numBins: 4,
      range: ['white', 'blue'],
      scale: scaleQuantile,
      valueAccessor,
    });
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new EqualFrequenciesAttributeDataDimensionBuilder<number>()._buildSpec()
    ).toThrowError(
      /^Equal Frequencies Bins Dimension: valueAccessor is required/
    );
  });
});
