import { OrdinalChartMultipleDimensionBuilder } from './ordinal-chart-multiple-builder';
import {
  OrdinalChartMultipleSpec,
  resolveOrdinalChartMultiple,
} from './ordinal-chart-multiple-spec';

type Datum = { value: number; field: string };

const data: Datum[] = [
  { value: 1, field: 'b' },
  { value: 2, field: 'a' },
  { value: 3, field: 'c' },
  { value: 4, field: 'b' },
  { value: 5, field: 'a' },
];

const spec: OrdinalChartMultipleSpec<Datum, string> = {
  kind: 'ordinal',
  valueAccessor: (d) => d.field,
  domain: undefined,
};

describe('resolveOrdinalChartMultiple()', () => {
  it('returns one value per datum, in data order', () => {
    const { values } = resolveOrdinalChartMultiple(spec, data);
    expect(values).toEqual(['b', 'a', 'c', 'b', 'a']);
  });

  it('passes the index of a datum to the value accessor', () => {
    const { values } = resolveOrdinalChartMultiple(
      { ...spec, valueAccessor: (d, i) => `${d.field}${i}` },
      data
    );
    expect(values).toEqual(['b0', 'a1', 'c2', 'b3', 'a4']);
  });

  describe('domain', () => {
    it('is the unique values of the data in order of first appearance if the user sets no domain', () => {
      const { domain } = resolveOrdinalChartMultiple(spec, data);
      expect(domain).toEqual(['b', 'a', 'c']);
    });
    it("is the unique values of the user's domain in the user's order, and ignores values from the data", () => {
      const userDomain = ['f', 'e', 'f', 'a'];
      const { domain } = resolveOrdinalChartMultiple(
        { ...spec, domain: userDomain },
        data
      );
      expect(domain).toEqual(['f', 'e', 'a']);
      expect(userDomain).toEqual(['f', 'e', 'f', 'a']);
    });
    it('holds equal dates once', () => {
      const { domain } = resolveOrdinalChartMultiple(
        {
          kind: 'ordinal',
          domain: undefined,
          valueAccessor: () => new Date(2020, 0, 1),
        },
        data
      );
      expect(domain).toEqual([new Date(2020, 0, 1)]);
    });
    it('is empty for empty data and no user domain', () => {
      const { values, domain, domainIncludes } = resolveOrdinalChartMultiple(
        spec,
        []
      );
      expect(values).toEqual([]);
      expect(domain).toEqual([]);
      expect(domainIncludes('a')).toBeFalse();
    });
    it("is the user's domain for empty data", () => {
      const { domain } = resolveOrdinalChartMultiple(
        { ...spec, domain: ['a', 'b'] },
        []
      );
      expect(domain).toEqual(['a', 'b']);
    });
  });

  describe('domainIncludes()', () => {
    it('is true for a value in the domain and false for a value outside it', () => {
      const { domainIncludes } = resolveOrdinalChartMultiple(
        { ...spec, domain: ['a', 'c'] },
        data
      );
      expect(domainIncludes('a')).toBeTrue();
      expect(domainIncludes('c')).toBeTrue();
      expect(domainIncludes('b')).toBeFalse();
      expect(domainIncludes('z')).toBeFalse();
    });
    it('compares dates by value', () => {
      const { domainIncludes } = resolveOrdinalChartMultiple(
        {
          kind: 'ordinal',
          domain: [new Date(2020, 0, 1)],
          valueAccessor: () => new Date(2020, 0, 1),
        },
        data
      );
      expect(domainIncludes(new Date(2020, 0, 1))).toBeTrue();
      expect(domainIncludes(new Date(2021, 0, 1))).toBeFalse();
    });
  });
});

describe('OrdinalChartMultipleDimensionBuilder _build()', () => {
  it('returns what the user set', () => {
    const valueAccessor = (d: Datum) => d.field;
    expect(
      new OrdinalChartMultipleDimensionBuilder<Datum, string>()
        .valueAccessor(valueAccessor)
        .domain(['a'])
        ._build('Multiples')
    ).toEqual({
      kind: 'ordinal',
      domain: ['a'],
      valueAccessor,
    });
  });
  it('returns an undefined domain if the user sets none', () => {
    expect(
      new OrdinalChartMultipleDimensionBuilder<Datum, string>()
        .valueAccessor((d) => d.field)
        ._build('Multiples').domain
    ).toBeUndefined();
  });
  it('returns an undefined domain if the user resets it with null', () => {
    expect(
      new OrdinalChartMultipleDimensionBuilder<Datum, string>()
        .valueAccessor((d) => d.field)
        .domain(['a'])
        .domain(null)
        ._build('Multiples').domain
    ).toBeUndefined();
  });
  it('throws if the user has not set valueAccessor', () => {
    const builder = new OrdinalChartMultipleDimensionBuilder<Datum, string>();
    expect(() => builder._build('Multiples')).toThrowError(
      /^Multiples Dimension: valueAccessor is required/
    );
  });
});
