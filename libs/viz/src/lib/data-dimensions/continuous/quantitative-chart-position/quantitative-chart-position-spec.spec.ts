import { scaleLinear, scaleSqrt } from 'd3';
import { ConcreteDomainPadding } from './domain-padding/concrete-domain-padding';
import { PercentOverDomainPadding } from './domain-padding/percent-over/percent-over';
import { PixelDomainPadding } from './domain-padding/pixel/pixel';
import { QuantitativeChartPositionDimensionBuilder } from './quantitative-chart-position-builder';
import {
  getNumberValues,
  QuantitativeChartPositionSpec,
  resolveQuantitativeChartPosition,
  resolveQuantitativeDomain,
} from './quantitative-chart-position-spec';

const spec: QuantitativeChartPositionSpec<{ value: number | null }> = {
  kind: 'quantitative',
  valueAccessor: (d) => d.value,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  includeZeroInDomain: false,
  domainPadding: undefined,
  scaleFn: scaleLinear,
};

describe('getNumberValues()', () => {
  it('returns one value per datum, in data order, and keeps missing values', () => {
    expect(
      getNumberValues(spec, [{ value: 2 }, { value: null }, { value: 1 }])
    ).toEqual([2, null, 1]);
  });
});

describe('resolveQuantitativeDomain()', () => {
  const options: Pick<typeof spec, 'domain' | 'includeZeroInDomain'> = {
    domain: undefined,
    includeZeroInDomain: false,
  };

  it("is the user's domain, then the derived extent, then the [min, max] of the values", () => {
    expect(
      resolveQuantitativeDomain(
        { ...options, domain: [5, 1] },
        [2, 9],
        [20, 80]
      )
    ).toEqual([5, 1]);
    expect(resolveQuantitativeDomain(options, [2, 9], [20, 80])).toEqual([
      20, 80,
    ]);
    expect(resolveQuantitativeDomain(options, [9, null, 2])).toEqual([2, 9]);
  });

  it('is [0, 0] if there are no numeric values', () => {
    expect(resolveQuantitativeDomain(options, [null, undefined])).toEqual([
      0, 0,
    ]);
  });

  it('is extended to zero if includeZeroInDomain is true', () => {
    const zeroOptions = { ...options, includeZeroInDomain: true };
    expect(resolveQuantitativeDomain(zeroOptions, [2, 9])).toEqual([0, 9]);
    expect(resolveQuantitativeDomain(zeroOptions, [-9, -2])).toEqual([-9, 0]);
  });
});

describe('resolveQuantitativeChartPosition()', () => {
  it("sets kind to 'quantitative'", () => {
    expect(resolveQuantitativeChartPosition(spec, []).kind).toBe(
      'quantitative'
    );
  });

  describe('domain', () => {
    it('is the [min, max] of the values', () => {
      expect(
        resolveQuantitativeChartPosition(spec, [3, 1, 5, 2]).domain
      ).toEqual([1, 5]);
    });
    it('ignores missing values', () => {
      expect(
        resolveQuantitativeChartPosition(spec, [3, null, 5, undefined]).domain
      ).toEqual([3, 5]);
    });
    it('is the derived extent if given', () => {
      expect(
        resolveQuantitativeChartPosition(spec, [1, 5], [20, 80]).domain
      ).toEqual([20, 80]);
    });
    it("is the user's domain if set, even with a derived extent", () => {
      const userSpec = { ...spec, domain: [5, 1] } as const;
      expect(resolveQuantitativeChartPosition(userSpec, [2, 9]).domain).toEqual(
        [5, 1]
      );
      expect(
        resolveQuantitativeChartPosition(userSpec, [2, 9], [20, 80]).domain
      ).toEqual([5, 1]);
    });
    it('is [0, 0] if there are no numeric values', () => {
      [true, false].forEach((includeZeroInDomain) => {
        const zeroSpec = { ...spec, includeZeroInDomain };
        expect(resolveQuantitativeChartPosition(zeroSpec, []).domain).toEqual([
          0, 0,
        ]);
        expect(
          resolveQuantitativeChartPosition(zeroSpec, [null, undefined]).domain
        ).toEqual([0, 0]);
      });
    });
    it('is extended to zero if includeZeroInDomain is true', () => {
      const zeroSpec = { ...spec, includeZeroInDomain: true };
      expect(resolveQuantitativeChartPosition(zeroSpec, [1, 5]).domain).toEqual(
        [0, 5]
      );
      expect(
        resolveQuantitativeChartPosition(zeroSpec, [-5, -1]).domain
      ).toEqual([-5, 0]);
      expect(
        resolveQuantitativeChartPosition(zeroSpec, [-5, 5]).domain
      ).toEqual([-5, 5]);
      expect(
        resolveQuantitativeChartPosition(zeroSpec, [1, 5], [20, 80]).domain
      ).toEqual([0, 80]);
      expect(
        resolveQuantitativeChartPosition({ ...zeroSpec, domain: [2, 4] }, [])
          .domain
      ).toEqual([0, 4]);
    });
  });

  it('says whether zero is in the domain', () => {
    const includesZero = (low: number, high: number) =>
      resolveQuantitativeChartPosition(spec, [low, high]).domainIncludesZero;
    expect(includesZero(0, 5)).toBeTrue();
    expect(includesZero(-5, 5)).toBeTrue();
    expect(includesZero(-5, 0)).toBeTrue();
    expect(includesZero(-5, -1)).toBeFalse();
    expect(includesZero(1, 5)).toBeFalse();
  });

  describe('scaleForRange()', () => {
    it("makes a scale from the spec's scale function, the domain and the range", () => {
      const scale = resolveQuantitativeChartPosition(
        { ...spec, scaleFn: scaleSqrt },
        [0, 100]
      ).scaleForRange([0, 10]);
      expect(scale.domain()).toEqual([0, 100]);
      expect(scale.range()).toEqual([0, 10]);
      expect(scale(25)).toBeCloseTo(5);
    });
    it('pads the domain of the scale, and not the resolved domain', () => {
      const resolved = resolveQuantitativeChartPosition(
        {
          ...spec,
          domainPadding: new PercentOverDomainPadding({ percentOver: 0.1 }),
        },
        [0, 100]
      );
      const [low, high] = resolved.scaleForRange([0, 10]).domain();
      expect(low).toBe(0);
      expect(high).toBeCloseTo(110);
      expect(resolved.domain).toEqual([0, 100]);
    });
    it('pads both ends of a domain that crosses zero', () => {
      const [low, high] = resolveQuantitativeChartPosition(
        {
          ...spec,
          domainPadding: new PercentOverDomainPadding({ percentOver: 0.1 }),
        },
        [-10, 100]
      )
        .scaleForRange([0, 10])
        .domain();
      expect(low).toBeCloseTo(-11);
      expect(high).toBeCloseTo(110);
    });
    it('pads a domain that runs from high to low', () => {
      const getDomain = (
        domain: [number, number],
        domainPadding: ConcreteDomainPadding
      ) =>
        resolveQuantitativeChartPosition({ ...spec, domain, domainPadding }, [])
          .scaleForRange([0, 100])
          .domain();
      const percentOver = new PercentOverDomainPadding({ percentOver: 0.1 });
      const [high, low] = getDomain([100, -10], percentOver);
      expect(high).toBeCloseTo(110);
      expect(low).toBeCloseTo(-11);
      expect(getDomain([10, 5], percentOver)).toEqual([11, 5]);

      const pixels = new PixelDomainPadding({ numPixels: 20 });
      const [pixelHigh, pixelLow] = getDomain([30, -30], pixels);
      expect(pixelHigh).toBeCloseTo(50);
      expect(pixelLow).toBeCloseTo(-50);
    });
    it('computes pixel padding again for each range', () => {
      const { scaleForRange } = resolveQuantitativeChartPosition(
        { ...spec, domainPadding: new PixelDomainPadding({ numPixels: 20 }) },
        [0, 100]
      );
      expect(scaleForRange([0, 100])(100)).toBeCloseTo(80);
      expect(scaleForRange([0, 400])(100)).toBeCloseTo(380);
      expect(scaleForRange([0, 100])(100)).toBeCloseTo(80);
    });
  });
});

describe('QuantitativeChartPositionDimensionBuilder _build()', () => {
  it('returns what the user set, and the defaults for the rest', () => {
    const valueAccessor = (d: number) => d;
    expect(
      new QuantitativeChartPositionDimensionBuilder<number>()
        .valueAccessor(valueAccessor)
        .domain([1, 2])
        .formatSpecifier('.1f')
        ._build('X')
    ).toEqual({
      kind: 'quantitative',
      domain: [1, 2],
      domainPadding: undefined,
      formatFunction: undefined,
      formatSpecifier: '.1f',
      includeZeroInDomain: true,
      scaleFn: scaleLinear,
      valueAccessor,
    });
  });
  it('returns the default scale function if the user has unset scaleFn with null', () => {
    const { scaleFn } = new QuantitativeChartPositionDimensionBuilder<number>()
      .valueAccessor((d) => d)
      .scaleFn(scaleSqrt)
      .scaleFn(null)
      ._build('X');
    expect(scaleFn).toBe(scaleLinear);
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new QuantitativeChartPositionDimensionBuilder<number>()._build('X')
    ).toThrowError(/^X Dimension: valueAccessor is required/);
  });
});
