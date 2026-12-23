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
import { CategoricalChartPositionSpec } from './categorical/categorical-chart-position/categorical-chart-position-spec';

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

const categoricalSpec: CategoricalChartPositionSpec<Datum, string> = {
  kind: 'categorical',
  valueAccessor: (d) => d.name,
  formatFunction: undefined,
  domain: undefined,
  scaleType: 'band',
  align: 0.5,
  paddingInner: 0,
  paddingOuter: 0,
};

const data: Datum[] = [
  { amount: 2, day: new Date('2020-01-01'), name: 'a' },
  { amount: 4, day: new Date('2020-01-03'), name: 'b' },
];

const notReversed = { reverseCategoricalDomain: false };

describe('resolveContinuousChartPosition()', () => {
  it('resolves a number or a date dimension according to its kind', () => {
    const resolve = (spec: ContinuousChartPositionSpec<Datum>) =>
      resolveContinuousChartPosition(spec, data);
    expect(resolve(quantitativeSpec).kind).toBe('quantitative');
    expect(resolve(quantitativeSpec).domain).toEqual([2, 4]);
    expect(resolve(dateSpec).kind).toBe('date');
    expect(resolve(dateSpec).domain).toEqual([data[0].day, data[1].day]);
  });
});

describe('resolveChartPosition()', () => {
  it('resolves every kind of dimension', () => {
    const domains = [quantitativeSpec, dateSpec, categoricalSpec].map(
      (spec) => resolveChartPosition(spec, data, notReversed).domain
    );
    expect(domains).toEqual([
      [2, 4],
      [data[0].day, data[1].day],
      ['a', 'b'],
    ]);
  });
  it('reverses only a categorical domain', () => {
    const domains = [quantitativeSpec, dateSpec, categoricalSpec].map(
      (spec) =>
        resolveChartPosition(spec, data, { reverseCategoricalDomain: true })
          .domain
    );
    expect(domains).toEqual([
      [2, 4],
      [data[0].day, data[1].day],
      ['b', 'a'],
    ]);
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
  it('is true for a row whose categorical value is in the domain', () => {
    const dimension = resolveChartPosition(
      { ...categoricalSpec, domain: ['b'] },
      data,
      notReversed
    );
    expect([0, 1].map((i) => canPosition(dimension, i))).toEqual([false, true]);
  });
});

describe('scaleFitsPosition()', () => {
  // Typed as a mark gets them from the scales service.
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
  it('is true for a categorical dimension if a band or point scale holds its domain', () => {
    const dimension = resolveChartPosition(categoricalSpec, data, notReversed);
    const bandWithoutB = scaleBand<DataValue>(['a', 'c'], [0, 100]);
    expect(
      [linear, time, band, point, bandWithoutB].map((scale) =>
        scaleFitsPosition(scale, dimension)
      )
    ).toEqual([false, false, true, true, false]);
  });
  it('is false for a categorical dimension of numbers if the scale has no bands', () => {
    const dimension = resolveChartPosition<Datum, number>(
      { ...categoricalSpec, domain: undefined, valueAccessor: (d, i) => i },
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
    [quantitativeSpec, dateSpec, categoricalSpec].forEach((spec) => {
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
    ).toBe(datum.day.toString());
  });
  it('uses the value of a categorical dimension, and passes the index to its accessor', () => {
    expect(formatPositionValue(categoricalSpec, datum, 0)).toBe('a');
    expect(
      formatPositionValue(
        { ...categoricalSpec, valueAccessor: (d, i) => `${d.name}${i}` },
        datum,
        3
      )
    ).toBe('a3');
  });
  it('is an empty string for a missing value of every kind', () => {
    [quantitativeSpec, dateSpec, categoricalSpec].forEach((spec) => {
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
