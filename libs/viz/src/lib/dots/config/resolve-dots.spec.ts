import { ScaleContinuousNumeric, scaleLinear } from 'd3';
import { DateValue, NumberValue } from '../../core/types/values';
import { getVisualValue } from '../../data-dimensions/visual-value';
import { VicDotsConfigBuilder } from './dots-builder';
import { getDefined } from '../../testing/get-defined';

type Datum = {
  rain: NumberValue;
  snow: NumberValue;
  state: string;
  date: DateValue;
};

const data: Datum[] = [
  { rain: 50, snow: 2, state: 'AL', date: new Date('2020-01-01') },
  { rain: 54, snow: 1, state: 'AK', date: new Date('2021-01-01') },
  { rain: 66, snow: 82, state: 'AZ', date: new Date('2022-01-01') },
  { rain: 45, snow: 53, state: 'AK', date: new Date('2023-01-01') },
];

function getBuilder(
  rows: Datum[] = data
): VicDotsConfigBuilder<Datum, string, string> {
  return new VicDotsConfigBuilder<Datum, string, string>().data(rows);
}

describe('a resolved dots config', () => {
  it('holds the values and domain of each dimension', () => {
    const { x, y, fill, radius } = getBuilder()
      .xDate((x) => x.valueAccessor((d) => d.date))
      .yQuantitative((y) =>
        y.valueAccessor((d) => d.rain).includeZeroInDomain(true)
      )
      .fillCategorical((fill) => fill.valueAccessor((d) => d.state))
      .radiusQuantitative((radius) =>
        radius.valueAccessor((d) => d.snow).range([1, 82])
      )
      .getConfig();
    expect(x.values).toEqual(data.map((d) => d.date));
    expect(x.domain).toEqual([
      getDefined(data[0].date),
      getDefined(data[3].date),
    ]);
    expect(y.values).toEqual([50, 54, 66, 45]);
    expect(y.domain).toEqual([0, 66]);
    expect(fill.values).toEqual(['AL', 'AK', 'AZ', 'AK']);
    expect(fill.domain).toEqual(['AL', 'AK', 'AZ']);
    expect(radius.values).toEqual([2, 1, 82, 53]);
    expect(radius.domain).toEqual([1, 82]);
  });

  it('reverses an ordinal y domain, but not an ordinal x domain', () => {
    const { x, y } = getBuilder()
      .xOrdinal((x) => x.valueAccessor((d) => d.state))
      .yOrdinal((y) => y.valueAccessor((d) => d.state))
      .getConfig();
    expect(x.domain).toEqual(['AL', 'AK', 'AZ']);
    expect(y.domain).toEqual(['AZ', 'AK', 'AL']);
  });

  it('positions ordinal values on a point scale', () => {
    const { x } = getBuilder()
      .xOrdinal((x) => x.valueAccessor((d) => d.state).paddingOuter(0))
      .yQuantitative((y) => y.valueAccessor((d) => d.rain))
      .getConfig();
    const scale = x.scaleForRange([0, 100]);
    expect(scale.copy().domain().map(String)).toEqual(['AL', 'AK', 'AZ']);
    expect(scale.range()).toEqual([0, 100]);
  });

  it('has a domain of [0, 0] for a quantitative dimension without numeric values', () => {
    const { x, y, fill, radius } = getBuilder([])
      .xQuantitative((x) => x.valueAccessor((d) => d.rain))
      .yQuantitative((y) => y.valueAccessor((d) => d.rain))
      .fillQuantitative((fill) =>
        fill.valueAccessor((d) => d.rain).range(['white', 'red'])
      )
      .radiusQuantitative((radius) =>
        radius.valueAccessor((d) => d.rain).range([1, 2])
      )
      .getConfig();
    [x, y, fill, radius].forEach((dimension) =>
      expect(dimension.domain).toEqual([0, 0])
    );
  });

  describe('valueIndices', () => {
    it('holds every row that has a value on both axes, even if ordinal values repeat', () => {
      const config = getBuilder()
        .xOrdinal((x) => x.valueAccessor((d) => d.state))
        .yQuantitative((y) => y.valueAccessor((d) => d.rain))
        .getConfig();
      expect(config.valueIndices).toEqual([0, 1, 2, 3]);
    });

    it('leaves out rows without a number or a valid date', () => {
      const rows: Datum[] = [
        data[0],
        { ...data[1], rain: null },
        { ...data[1], rain: undefined },
        { ...data[1], rain: NaN },
        { ...data[1], date: null },
        { ...data[1], date: new Date('not a date') },
        data[3],
      ];
      const config = getBuilder(rows)
        .xDate((x) => x.valueAccessor((d) => d.date))
        .yQuantitative((y) => y.valueAccessor((d) => d.rain))
        .getConfig();
      expect(config.valueIndices).toEqual([0, 6]);
    });

    it('leaves out rows whose ordinal value is not in the domain set by the user', () => {
      const onX = getBuilder()
        .xOrdinal((x) => x.valueAccessor((d) => d.state).domain(['AL', 'AZ']))
        .yQuantitative((y) => y.valueAccessor((d) => d.rain))
        .getConfig();
      const onY = getBuilder()
        .xQuantitative((x) => x.valueAccessor((d) => d.rain))
        .yOrdinal((y) => y.valueAccessor((d) => d.state).domain(['AK']))
        .getConfig();
      expect(onX.valueIndices).toEqual([0, 2]);
      expect(onY.valueIndices).toEqual([1, 3]);
    });

    it('keeps rows without a fill or radius value', () => {
      const config = getBuilder([{ ...data[0], snow: null }, data[1]])
        .xQuantitative((x) => x.valueAccessor((d) => d.rain))
        .yQuantitative((y) => y.valueAccessor((d) => d.rain))
        .fillQuantitative((fill) =>
          fill.valueAccessor((d) => d.snow).range(['white', 'red'])
        )
        .radiusQuantitative((radius) =>
          radius.valueAccessor((d) => d.snow).range([1, 2])
        )
        .getConfig();
      expect(config.valueIndices).toEqual([0, 1]);
    });
  });

  it('gives a row without a value what the fill or radius scale returns for a missing value', () => {
    const getScaled = (
      fillScaleFn: () => ScaleContinuousNumeric<string, string>,
      radiusScaleFn: () => ScaleContinuousNumeric<number, number>
    ) => {
      const { fill, radius } = getBuilder([{ ...data[0], snow: null }, data[1]])
        .xQuantitative((x) => x.valueAccessor((d) => d.rain))
        .yQuantitative((y) => y.valueAccessor((d) => d.rain))
        .fillQuantitative((fill) =>
          fill
            .valueAccessor((d) => d.snow)
            .range(['white', 'red'])
            .scaleFn(fillScaleFn)
        )
        .radiusQuantitative((radius) =>
          radius
            .valueAccessor((d) => d.snow)
            .range([1, 2])
            .scaleFn(radiusScaleFn)
        )
        .getConfig();
      return [getVisualValue(fill, 0), getVisualValue(radius, 0)];
    };
    expect(
      getScaled(
        () => scaleLinear<string>(),
        () => scaleLinear()
      )
    ).toEqual([undefined, undefined]);
    expect(
      getScaled(
        () => scaleLinear<string>().unknown('pink'),
        () => scaleLinear().unknown(7)
      )
    ).toEqual(['pink', 7]);
  });

  it('holds the spec that the user built', () => {
    const { spec } = getBuilder()
      .xQuantitative((x) => x.valueAccessor((d) => d.rain))
      .yQuantitative((y) => y.valueAccessor((d) => d.rain))
      .datumClass('my-class')
      .mixBlendMode('multiply')
      .opacity(0.5)
      .stroke((stroke) => stroke.color('black').width(1))
      .getConfig();
    expect(spec.data).toBe(data);
    expect(spec.marksClass).toBe('vic-dots');
    expect(spec.mixBlendMode).toBe('multiply');
    expect(spec.opacity).toBe(0.5);
    expect(spec.pointerDetectionRadius).toBe(12);
    expect(spec.datumClass(data[0], 0)).toBe('my-class');
    expect(spec.stroke).toEqual({
      color: 'black',
      dasharray: 'none',
      linecap: 'round',
      linejoin: 'round',
      opacity: 1,
      width: 1,
    });
  });

  it('is not changed by later calls to the builder', () => {
    const builder = getBuilder()
      .xQuantitative((x) => x.valueAccessor((d) => d.rain))
      .yQuantitative((y) => y.valueAccessor((d) => d.rain));
    const config = builder.getConfig();
    const nextConfig = builder.data(data.slice(0, 1)).opacity(0.5).getConfig();
    expect(nextConfig.valueIndices).toEqual([0]);
    expect(config.valueIndices).toEqual([0, 1, 2, 3]);
    expect(config.spec.opacity).toBe(1);
  });
});
