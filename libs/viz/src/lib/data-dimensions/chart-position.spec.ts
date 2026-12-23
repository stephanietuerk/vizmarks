import { scaleBand, scaleLinear, scalePoint, scaleUtc } from 'd3';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { DataValue, DateValue, NumberValue } from '../core/types/values';
import {
  canPosition,
  ContinuousChartPositionSpec,
  formatNumber,
  formatPositionValue,
  resolveChartPosition,
  resolveContinuousChartPosition,
  scaleFitsPosition,
} from './chart-position';
import { DateChartPositionSpec } from './continuous/date-chart-position/date-chart-position-spec';
import { QuantitativeChartPositionSpec } from './continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { OrdinalChartPositionSpec } from './ordinal/ordinal-chart-position/ordinal-chart-position-spec';

type Datum = { amount?: NumberValue; day?: DateValue; name?: string };

const quantitativeSpec: QuantitativeChartPositionSpec<Datum> = {
  kind: 'quantitative',
  valueAccessor: (d) => d.amount,
  formatFunction: undefined,
  formatSpecifier: undefined,
  domain: undefined,
  includeZeroInDomain: false,
  domainPadding: undefined,
  scaleFn: scaleLinear,
};

const dateSpec: DateChartPositionSpec<Datum> = {
  kind: 'date',
  valueAccessor: (d) => d.day,
  formatFunction: undefined,
  formatSpecifier: '%Y-%m-%d',
  domain: undefined,
  scaleFn: () => scaleUtc(),
};

const ordinalSpec: OrdinalChartPositionSpec<Datum, string> = {
  kind: 'ordinal',
  // The type does not allow a missing value, but data can hold one.
  valueAccessor: (d) => d.name as string,
  formatFunction: undefined,
  domain: undefined,
  scaleType: 'band',
  align: 0.5,
  paddingInner: 0,
  paddingOuter: 0,
};

const days: [Date, Date] = [new Date('2020-01-01'), new Date('2020-01-03')];
const data: Datum[] = [
  { amount: 2, day: days[0], name: 'a' },
  { amount: 4, day: days[1], name: 'b' },
];

const notReversed = { reverseOrdinalDomain: false };

describe('resolveContinuousChartPosition()', () => {
  it('resolves a quantitative or a date dimension according to its kind', () => {
    const resolve = (spec: ContinuousChartPositionSpec<Datum>) =>
      resolveContinuousChartPosition(spec, data);
    expect(resolve(quantitativeSpec).kind).toBe('quantitative');
    expect(resolve(quantitativeSpec).domain).toEqual([2, 4]);
    expect(resolve(dateSpec).kind).toBe('date');
    expect(resolve(dateSpec).domain).toEqual(days);
  });
});

describe('resolveChartPosition()', () => {
  it('resolves every kind of dimension', () => {
    const domains = [quantitativeSpec, dateSpec, ordinalSpec].map(
      (spec) => resolveChartPosition(spec, data, notReversed).domain
    );
    expect(domains).toEqual([[2, 4], days, ['a', 'b']]);
  });
  it('reverses only an ordinal domain', () => {
    const domains = [quantitativeSpec, dateSpec, ordinalSpec].map(
      (spec) =>
        resolveChartPosition(spec, data, { reverseOrdinalDomain: true }).domain
    );
    expect(domains).toEqual([[2, 4], days, ['b', 'a']]);
  });
});

describe('canPosition()', () => {
  it('is true for a row that has a number', () => {
    const dimension = resolveContinuousChartPosition(quantitativeSpec, [
      { amount: 0 },
      { amount: null },
      {},
    ]);
    expect([0, 1, 2].map((i) => canPosition(dimension, i))).toEqual([
      true,
      false,
      false,
    ]);
  });
  it('is true for a row that has a valid date', () => {
    const dimension = resolveContinuousChartPosition(dateSpec, [
      { day: new Date(0) },
      { day: null },
      {},
      { day: new Date('not a date') },
    ]);
    expect([0, 1, 2, 3].map((i) => canPosition(dimension, i))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
  it('is true for a row whose ordinal value is in the domain', () => {
    const dimension = resolveChartPosition(
      { ...ordinalSpec, domain: ['b'] },
      data,
      notReversed
    );
    expect([0, 1].map((i) => canPosition(dimension, i))).toEqual([false, true]);
  });
});

describe('scaleFitsPosition()', () => {
  // Typed as a marks component gets them from the scales service.
  const linear: XyChartScales['x'] = scaleLinear([0, 1], [0, 100]);
  const time: XyChartScales['x'] = scaleUtc(
    [new Date(0), new Date(1)],
    [0, 100]
  );
  const band: XyChartScales['x'] = scaleBand<DataValue>(
    ['a', 'b', 'c'],
    [0, 100]
  );
  const point: XyChartScales['x'] = scalePoint<DataValue>(['a', 'b'], [0, 100]);

  it('is true for number and date dimensions if the scale has no bands', () => {
    [quantitativeSpec, dateSpec].forEach((spec) => {
      const dimension = resolveContinuousChartPosition(spec, data);
      expect(
        [linear, time, band, point].map((scale) =>
          scaleFitsPosition(scale, dimension)
        )
      ).toEqual([true, true, false, false]);
    });
  });
  it('is true for an ordinal dimension if a band or point scale holds its domain', () => {
    const dimension = resolveChartPosition(ordinalSpec, data, notReversed);
    const bandWithoutB: XyChartScales['x'] = scaleBand<DataValue>(
      ['a', 'c'],
      [0, 100]
    );
    expect(
      [linear, time, band, point, bandWithoutB].map((scale) =>
        scaleFitsPosition(scale, dimension)
      )
    ).toEqual([false, false, true, true, false]);
  });
  it('is false for an ordinal dimension of numbers if the scale has no bands', () => {
    const dimension = resolveChartPosition<Datum, number>(
      { ...ordinalSpec, domain: undefined, valueAccessor: (d, i) => i },
      data,
      notReversed
    );
    expect(scaleFitsPosition(linear, dimension)).toBeFalse();
  });
});

describe('formatPositionValue()', () => {
  const [datum] = data;

  it('uses the format function of every kind of dimension if set', () => {
    const formatFunction = (d: Datum) => `${d.name}!`;
    [quantitativeSpec, dateSpec, ordinalSpec].forEach((spec) => {
      expect(formatPositionValue({ ...spec, formatFunction }, datum, 0)).toBe(
        'a!'
      );
    });
  });
  it('uses the format specifier of a number dimension, or the number as it is', () => {
    expect(
      formatPositionValue(
        { ...quantitativeSpec, formatSpecifier: '.1f' },
        datum,
        0
      )
    ).toBe('2.0');
    expect(formatPositionValue(quantitativeSpec, datum, 0)).toBe('2');
  });
  it('uses the format specifier of a date dimension in UTC, or the date as it is', () => {
    expect(formatPositionValue(dateSpec, datum, 0)).toBe('2020-01-01');
    expect(
      formatPositionValue({ ...dateSpec, formatSpecifier: '' }, datum, 0)
    ).toBe(days[0].toString());
  });
  it('uses the value of an ordinal dimension, and passes the index to its accessor', () => {
    expect(formatPositionValue(ordinalSpec, datum, 0)).toBe('a');
    expect(
      formatPositionValue(
        { ...ordinalSpec, valueAccessor: (d, i) => `${d.name}${i}` },
        datum,
        3
      )
    ).toBe('a3');
  });
  it('is an empty string for a missing value of every kind', () => {
    [quantitativeSpec, dateSpec, ordinalSpec].forEach((spec) => {
      expect(formatPositionValue(spec, {}, 0)).toBe('');
    });
    expect(
      formatPositionValue(dateSpec, { day: new Date('not a date') }, 0)
    ).toBe('');
  });
});

describe('formatNumber()', () => {
  it('formats a number, and returns an empty string for a missing value', () => {
    expect(formatNumber(0, '.1f')).toBe('0.0');
    expect(formatNumber(0, undefined)).toBe('0');
    expect(formatNumber(null, '.1f')).toBe('');
    expect(formatNumber(undefined, undefined)).toBe('');
  });
});
