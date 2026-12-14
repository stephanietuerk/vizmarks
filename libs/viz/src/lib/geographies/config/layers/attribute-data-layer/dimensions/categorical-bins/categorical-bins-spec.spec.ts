import { scaleOrdinal } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { CategoricalBinsBuilder } from './categorical-bins-builder';
import {
  CategoricalBinsSpec,
  resolveCategoricalBins,
} from './categorical-bins-spec';

const spec: CategoricalBinsSpec<string | null | undefined> = {
  binType: BinStrategy.categorical,
  valueAccessor: (d) => d,
  formatFunction: undefined,
  domain: undefined,
  nullColor: 'gray',
  range: ['red', 'blue', 'green', 'yellow'],
  scale: () => scaleOrdinal<string, string>(),
};

describe('resolveCategoricalBins()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = ['b', null, 'a', undefined, 'b'];
    expect(resolveCategoricalBins(spec, data).values).toEqual(data);
  });

  describe('domain', () => {
    it('is the unique values, in data order', () => {
      expect(resolveCategoricalBins(spec, ['b', 'a', 'b']).domain).toEqual([
        'b',
        'a',
      ]);
    });
    it("is the unique values of the user's domain if set", () => {
      expect(
        resolveCategoricalBins({ ...spec, domain: ['c', 'a', 'c'] }, ['a', 'b'])
          .domain
      ).toEqual(['c', 'a']);
    });
    it('does not include a missing value', () => {
      expect(
        resolveCategoricalBins(spec, [null, 'a', undefined]).domain
      ).toEqual(['a']);
    });
    it('includes an empty string', () => {
      expect(resolveCategoricalBins(spec, ['', 'a']).domain).toEqual(['', 'a']);
    });
    it('is empty if there are no categories', () => {
      expect(resolveCategoricalBins(spec, [null]).domain).toEqual([]);
      expect(resolveCategoricalBins(spec, []).domain).toEqual([]);
    });
  });

  describe('range', () => {
    it('has no more colors than categories', () => {
      expect(resolveCategoricalBins(spec, ['a', null, 'b']).range).toEqual([
        'red',
        'blue',
      ]);
    });
    it('is not lengthened if there are more categories than colors', () => {
      const { range, fillAt } = resolveCategoricalBins(
        { ...spec, range: ['red', 'blue'] },
        ['a', 'b', 'c']
      );
      expect(range).toEqual(['red', 'blue']);
      expect(fillAt(2)).toBe('red');
    });
  });

  describe('fillAt()', () => {
    it('returns the color of the category of the row', () => {
      const { fillAt } = resolveCategoricalBins(spec, ['a', 'b', 'a']);
      expect([0, 1, 2].map(fillAt)).toEqual(['red', 'blue', 'red']);
    });
    it('returns nullColor for a row with no category', () => {
      const { fillAt } = resolveCategoricalBins(spec, [null, 'a', undefined]);
      expect([0, 1, 2].map(fillAt)).toEqual(['gray', 'red', 'gray']);
    });
    it("returns nullColor for a row with no category if there is a user's domain", () => {
      const { fillAt } = resolveCategoricalBins(
        { ...spec, domain: ['a', 'b'] },
        ['a', null, undefined]
      );
      expect([0, 1, 2].map(fillAt)).toEqual(['red', 'gray', 'gray']);
    });
    it("returns nullColor for a category that is not in the user's domain", () => {
      const { fillAt } = resolveCategoricalBins({ ...spec, domain: ['b'] }, [
        'a',
        'b',
      ]);
      expect([0, 1].map(fillAt)).toEqual(['gray', 'red']);
    });
  });

  describe('displayValueAt()', () => {
    it('returns the category, or undefined if there is none', () => {
      const { displayValueAt } = resolveCategoricalBins(spec, ['a', null]);
      expect([0, 1].map(displayValueAt)).toEqual(['a', undefined]);
    });
    it('returns what formatFunction returns for the datum if set', () => {
      const { displayValueAt } = resolveCategoricalBins(
        { ...spec, formatFunction: (d) => `Category: ${d}` },
        ['a', null]
      );
      expect([0, 1].map(displayValueAt)).toEqual([
        'Category: a',
        'Category: null',
      ]);
    });
  });

  it('does not change the spec', () => {
    const before = { ...spec, range: [...spec.range] };
    resolveCategoricalBins(spec, ['a']);
    expect(spec).toEqual(before);
  });
});

describe('CategoricalBinsBuilder _build()', () => {
  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scale = () => scaleOrdinal<string, string>();
    const valueAccessor = (d: string) => d;
    expect(
      new CategoricalBinsBuilder<string>()
        .valueAccessor(valueAccessor)
        .domain(['a'])
        .formatFunction(formatFunction)
        .nullColor('gray')
        .range(['red'])
        .scale(scale)
        ._build()
    ).toEqual({
      binType: BinStrategy.categorical,
      domain: ['a'],
      formatFunction,
      nullColor: 'gray',
      range: ['red'],
      scale,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    const { domain, nullColor, range, scale, valueAccessor } =
      new CategoricalBinsBuilder<string>()._build();
    expect(domain).toBeUndefined();
    expect(nullColor).toBe('whitesmoke');
    expect(range).toEqual(['white', 'lightslategray']);
    expect(scale).toBe(scaleOrdinal);
    expect(valueAccessor('a')).toBe('');
  });
});
