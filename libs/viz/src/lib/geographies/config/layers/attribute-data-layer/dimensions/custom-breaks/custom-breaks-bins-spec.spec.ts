import { interpolateLab, interpolateRgb, scaleThreshold } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { CustomBreaksBinsAttributeDataDimensionBuilder } from './custom-breaks-bins-builder';
import {
  CustomBreaksBinsSpec,
  resolveCustomBreaksBins,
} from './custom-breaks-bins-spec';

const spec: CustomBreaksBinsSpec<NumberValue> = {
  binType: BinStrategy.customBreaks,
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: undefined,
  breakValues: [0, 2, 5, 10],
  interpolator: interpolateRgb,
  nullColor: 'gray',
  range: ['red', 'blue', 'green'],
  scale: () => scaleThreshold<number, string>(),
};

describe('resolveCustomBreaksBins()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [3, null, 1, undefined];
    expect(resolveCustomBreaksBins(spec, data).values).toEqual(data);
  });

  it("returns sorted breakValues and does not change the spec's", () => {
    const breakValues = [10, 0, 5, 2];
    expect(
      resolveCustomBreaksBins({ ...spec, breakValues }, []).breakValues
    ).toEqual([0, 2, 5, 10]);
    expect(breakValues).toEqual([10, 0, 5, 2]);
  });

  it('returns one bin fewer than there are breakValues', () => {
    expect(resolveCustomBreaksBins(spec, []).numBins).toBe(3);
  });

  describe('range', () => {
    it("is the spec's range if it has one color per bin, or more", () => {
      expect(resolveCustomBreaksBins(spec, []).range).toEqual(spec.range);
      expect(
        resolveCustomBreaksBins({ ...spec, breakValues: [0, 1, 2] }, []).range
      ).toEqual(spec.range);
    });
    it('is interpolated if there are fewer colors than bins', () => {
      expect(
        resolveCustomBreaksBins({ ...spec, range: ['black', 'white'] }, [])
          .range
      ).toEqual(['rgb(0, 0, 0)', 'rgb(128, 128, 128)', 'rgb(255, 255, 255)']);
    });
  });

  describe('fillAt()', () => {
    it('returns the color of the bin of the row, and of the outer bins for values outside the breaks', () => {
      const { fillAt } = resolveCustomBreaksBins(spec, [-1, 0, 2, 5, 9.9, 99]);
      expect([0, 1, 2, 3, 4].map(fillAt)).toEqual([
        'red',
        'red',
        'blue',
        'green',
        'green',
      ]);
    });
    it('returns nullColor for a row with no value', () => {
      const { fillAt } = resolveCustomBreaksBins(spec, [null, undefined, NaN]);
      expect([0, 1, 2].map(fillAt)).toEqual(['gray', 'gray', 'gray']);
    });
  });

  it('displayValueAt() formats the value, and returns undefined if there is none', () => {
    const { displayValueAt } = resolveCustomBreaksBins(
      { ...spec, formatSpecifier: '.2f' },
      [1, null]
    );
    expect([0, 1].map(displayValueAt)).toEqual(['1.00', undefined]);
  });
});

describe('CustomBreaksBinsAttributeDataDimensionBuilder _buildSpec()', () => {
  const valueAccessor = (d: number) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    expect(
      new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .breakValues([3, 1, 2])
        .formatFunction(formatFunction)
        .formatSpecifier('.1f')
        .interpolator(interpolateRgb)
        .nullColor('gray')
        .range(['red', 'blue'])
        ._buildSpec()
    ).toEqual({
      binType: BinStrategy.customBreaks,
      breakValues: [3, 1, 2],
      formatFunction,
      formatSpecifier: '.1f',
      interpolator: interpolateRgb,
      nullColor: 'gray',
      range: ['red', 'blue'],
      scale: scaleThreshold,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    expect(
      new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .breakValues([0, 1])
        ._buildSpec()
    ).toEqual({
      binType: BinStrategy.customBreaks,
      breakValues: [0, 1],
      formatFunction: undefined,
      formatSpecifier: undefined,
      interpolator: interpolateLab,
      nullColor: 'whitesmoke',
      range: ['white', 'slategray'],
      scale: scaleThreshold,
      valueAccessor,
    });
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
        .breakValues([0, 1])
        ._buildSpec()
    ).toThrowError(/^Custom Breaks Bins Dimension: valueAccessor is required/);
  });
  it('throws if the user has not set breakValues', () => {
    expect(() =>
      new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        ._buildSpec()
    ).toThrowError(/^Custom Breaks Bins Dimension: breakValues are required/);
  });
  it('logs an error and returns a spec if there are fewer than two breakValues', () => {
    const consoleError = spyOn(console, 'error');
    const { breakValues } =
      new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .breakValues([1])
        ._buildSpec();
    expect(breakValues).toEqual([1]);
    expect(consoleError).toHaveBeenCalledOnceWith(
      'Custom Breaks Bins Dimension: breakValues must have at least two values.'
    );
  });
});
