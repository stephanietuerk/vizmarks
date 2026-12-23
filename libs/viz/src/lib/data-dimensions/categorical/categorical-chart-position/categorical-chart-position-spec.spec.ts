import { CategoricalChartPositionDimensionBuilder } from './categorical-chart-position-builder';
import {
  CategoricalChartPositionSpec,
  resolveCategoricalChartPosition,
} from './categorical-chart-position-spec';

type Datum = { value: number; category: string };

const data: Datum[] = [
  { value: 1, category: 'a' },
  { value: 2, category: 'b' },
  { value: 3, category: 'c' },
  { value: 4, category: 'a' },
  { value: 5, category: 'b' },
];

const spec: CategoricalChartPositionSpec<Datum, string> = {
  kind: 'categorical',
  valueAccessor: (d) => d.category,
  formatFunction: undefined,
  domain: undefined,
  scaleType: 'band',
  align: 0.5,
  paddingInner: 0,
  paddingOuter: 0,
};

describe('resolveCategoricalChartPosition()', () => {
  it("sets kind to 'categorical'", () => {
    const { kind } = resolveCategoricalChartPosition(spec, data, {
      reverseDomain: false,
    });
    expect(kind).toBe('categorical');
  });

  it('returns one value per datum, in data order', () => {
    const { values } = resolveCategoricalChartPosition(spec, data, {
      reverseDomain: false,
    });
    expect(values).toEqual(['a', 'b', 'c', 'a', 'b']);
  });

  it('passes the index of a datum to the value accessor', () => {
    const { values } = resolveCategoricalChartPosition(
      { ...spec, valueAccessor: (d, i) => `${d.category}${i}` },
      data,
      { reverseDomain: false }
    );
    expect(values).toEqual(['a0', 'b1', 'c2', 'a3', 'b4']);
  });

  describe('domain', () => {
    const userDomain = ['e', 'f', 'g', 'e'];

    it('is the unique values of the data if the user sets no domain', () => {
      const { domain } = resolveCategoricalChartPosition(spec, data, {
        reverseDomain: false,
      });
      expect(domain).toEqual(['a', 'b', 'c']);
    });
    it('is the unique values of the data in reverse order if reverseDomain is true', () => {
      const { domain } = resolveCategoricalChartPosition(spec, data, {
        reverseDomain: true,
      });
      expect(domain).toEqual(['c', 'b', 'a']);
    });
    it("is the unique values of the user's domain, and ignores values from the data", () => {
      const { domain } = resolveCategoricalChartPosition(
        { ...spec, domain: userDomain },
        data,
        { reverseDomain: false }
      );
      expect(domain).toEqual(['e', 'f', 'g']);
    });
    it("is the unique values of the user's domain in reverse order if reverseDomain is true", () => {
      const { domain } = resolveCategoricalChartPosition(
        { ...spec, domain: userDomain },
        data,
        { reverseDomain: true }
      );
      expect(domain).toEqual(['g', 'f', 'e']);
      expect(userDomain).toEqual(['e', 'f', 'g', 'e']);
    });
    it('holds equal dates once', () => {
      const { domain } = resolveCategoricalChartPosition(
        {
          ...spec,
          domain: undefined,
          valueAccessor: () => new Date(2020, 0, 1),
        },
        data,
        { reverseDomain: false }
      );
      expect(domain).toEqual([new Date(2020, 0, 1)]);
    });
  });

  it('says whether a value is in the domain', () => {
    const { domainIncludes } = resolveCategoricalChartPosition(
      { ...spec, domain: ['c', 'd', 'b', 'a', 'd'] },
      data,
      { reverseDomain: false }
    );
    expect(domainIncludes('a')).toBeTrue();
    expect(domainIncludes('z')).toBeFalse();
  });

  describe('scaleForRange()', () => {
    it('makes a band scale with the padding and alignment of the spec', () => {
      const scale = resolveCategoricalChartPosition(
        { ...spec, paddingInner: 0.5, paddingOuter: 0.25, align: 0 },
        data,
        { reverseDomain: false }
      ).scaleForRange([0, 300]);
      expect(scale.domain()).toEqual(['a', 'b', 'c']);
      expect(scale.range()).toEqual([0, 300]);
      expect(scale.bandwidth()).toBeCloseTo(50);
      expect(scale('a')).toBeCloseTo(0);
      expect(scale('b')).toBeCloseTo(100);
      expect(scale('z')).toBeUndefined();
    });
    it('makes a point scale with the outer padding of the spec', () => {
      const scale = resolveCategoricalChartPosition(
        { ...spec, scaleType: 'point', paddingInner: 0.9, paddingOuter: 0.5 },
        data,
        { reverseDomain: false }
      ).scaleForRange([0, 300]);
      expect(scale.bandwidth()).toBe(0);
      expect(['a', 'b', 'c'].map((value) => scale(value))).toEqual([
        50, 150, 250,
      ]);
    });
    it('makes a new scale for each range', () => {
      const { scaleForRange } = resolveCategoricalChartPosition(spec, data, {
        reverseDomain: false,
      });
      const scale = scaleForRange([0, 300]);
      scaleForRange([0, 600]);
      expect(scale.range()).toEqual([0, 300]);
    });
  });
});

describe('CategoricalChartPositionDimensionBuilder _build()', () => {
  it('returns what the user set, and the defaults for the rest', () => {
    const valueAccessor = (d: Datum) => d.category;
    expect(
      new CategoricalChartPositionDimensionBuilder<Datum, string>()
        .valueAccessor(valueAccessor)
        .domain(['a'])
        ._build('point', 'X')
    ).toEqual({
      kind: 'categorical',
      align: 0.5,
      domain: ['a'],
      formatFunction: undefined,
      paddingInner: 0.1,
      paddingOuter: 0.1,
      scaleType: 'point',
      valueAccessor,
    });
  });
  it('throws if the user has not set valueAccessor', () => {
    const builder = new CategoricalChartPositionDimensionBuilder<
      Datum,
      string
    >();
    expect(() => builder._build('band', 'X')).toThrowError(
      /^X Dimension: valueAccessor is required/
    );
  });
});
