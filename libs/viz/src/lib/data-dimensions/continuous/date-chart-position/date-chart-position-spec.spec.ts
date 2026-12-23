import { scaleTime, scaleUtc } from 'd3';
import { DateValue } from '../../../core/types/values';
import { DateChartPositionDimensionBuilder } from './date-chart-position-builder';
import {
  DateChartPositionSpec,
  resolveDateChartPosition,
} from './date-chart-position-spec';

const spec: DateChartPositionSpec<DateValue> = {
  kind: 'date',
  valueAccessor: (d) => d,
  formatFunction: undefined,
  formatSpecifier: '%Y',
  domain: undefined,
  scaleFn: () => scaleUtc(),
};

const early = new Date('2020-01-01');
const middle = new Date('2020-01-06');
const late = new Date('2020-01-11');
const invalid = new Date('not a date');

describe('resolveDateChartPosition()', () => {
  it("sets kind to 'date'", () => {
    expect(resolveDateChartPosition(spec, []).kind).toBe('date');
  });

  it('returns one value per datum, in data order, and keeps missing values', () => {
    const data = [late, null, early, undefined, invalid];
    expect(resolveDateChartPosition(spec, data).values).toEqual(data);
  });

  describe('domain', () => {
    it('is the [min, max] of the values', () => {
      expect(
        resolveDateChartPosition(spec, [middle, late, early]).domain
      ).toEqual([early, late]);
    });
    it('ignores missing values and invalid dates', () => {
      expect(
        resolveDateChartPosition(spec, [invalid, late, null, middle, undefined])
          .domain
      ).toEqual([middle, late]);
    });
    it("is the user's domain if set, in the order given", () => {
      expect(
        resolveDateChartPosition({ ...spec, domain: [late, early] }, [middle])
          .domain
      ).toEqual([late, early]);
    });
    it('is [new Date(0), new Date(0)] if there are no valid dates', () => {
      [[], [null, undefined], [invalid]].forEach((data) => {
        expect(resolveDateChartPosition(spec, data).domain).toEqual([
          new Date(0),
          new Date(0),
        ]);
      });
    });
  });

  describe('scaleForRange()', () => {
    it("makes a scale from the spec's scale function, the domain and the range", () => {
      const domain = [new Date(2020, 0, 1), new Date(2020, 0, 3)] as const;
      const scale = resolveDateChartPosition(
        { ...spec, domain, scaleFn: () => scaleTime() },
        []
      ).scaleForRange([0, 100]);
      expect(scale.domain()).toEqual([...domain]);
      expect(scale.range()).toEqual([0, 100]);
      // Local midnight is a tick of scaleTime, and of scaleUtc only where local time is UTC.
      expect(scale.ticks(2)).toContain(new Date(2020, 0, 2));
    });
    it('makes a new scale for each range', () => {
      const { scaleForRange } = resolveDateChartPosition(spec, [early, late]);
      const scale = scaleForRange([0, 100]);
      expect(scaleForRange([0, 200])(middle)).toBeCloseTo(100);
      expect(scale(middle)).toBeCloseTo(50);
    });
  });
});

describe('DateChartPositionDimensionBuilder _build()', () => {
  const valueAccessor = (d: Date) => d;

  it('returns what the user set', () => {
    const formatFunction = () => 'formatted';
    const scaleFn = () => scaleTime();
    expect(
      new DateChartPositionDimensionBuilder<Date>()
        .valueAccessor(valueAccessor)
        .domain([early, late])
        .formatFunction(formatFunction)
        .formatSpecifier('%Y')
        .scaleFn(scaleFn)
        ._build('X')
    ).toEqual({
      kind: 'date',
      domain: [early, late],
      formatFunction,
      formatSpecifier: '%Y',
      scaleFn,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user did not set', () => {
    expect(
      new DateChartPositionDimensionBuilder<Date>()
        .valueAccessor(valueAccessor)
        ._build('X')
    ).toEqual({
      kind: 'date',
      domain: undefined,
      formatFunction: undefined,
      formatSpecifier: '%Y %m',
      scaleFn: scaleUtc,
      valueAccessor,
    });
  });
  it('returns the defaults for what the user has unset with null', () => {
    const { formatSpecifier, scaleFn } =
      new DateChartPositionDimensionBuilder<Date>()
        .valueAccessor(valueAccessor)
        .formatSpecifier('%B')
        .formatSpecifier(null)
        .scaleFn(() => scaleTime())
        .scaleFn(null)
        ._build('X');
    expect(formatSpecifier).toBe('%Y %m');
    expect(scaleFn).toBe(scaleUtc);
  });
  it('throws if the user has not set valueAccessor', () => {
    expect(() =>
      new DateChartPositionDimensionBuilder<Date>()._build('X')
    ).toThrowError(/^X Dimension: valueAccessor is required/);
  });
});
