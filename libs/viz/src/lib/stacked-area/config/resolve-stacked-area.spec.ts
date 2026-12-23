import { stackOffsetExpand, stackOrderReverse } from 'd3';
import { DateValue, NumberValue } from '../../core/types/values';
import { VicStackedAreaConfigBuilder } from './stacked-area-builder';
import { StackedAreaConfig } from './stacked-area-config';

type Datum = { date: DateValue; value: NumberValue; category: string };

const day = (n: number) => new Date(Date.UTC(2020, 0, n));

const data: Datum[] = [
  { date: day(1), value: 1, category: 'a' },
  { date: day(2), value: 2, category: 'a' },
  { date: day(3), value: 3, category: 'a' },
  { date: day(1), value: 4, category: 'b' },
  { date: day(3), value: null, category: 'b' },
];

function getBuilder(
  options: {
    rows?: Datum[];
    colorDomain?: string[];
    yDomain?: [number, number];
    includeZeroInDomain?: boolean;
  } = {}
): VicStackedAreaConfigBuilder<Datum, string> {
  return new VicStackedAreaConfigBuilder<Datum, string>()
    .data(options.rows ?? data)
    .xDate((x) => x.valueAccessor((d) => d.date))
    .y((y) =>
      y
        .valueAccessor((d) => d.value)
        .domain(options.yDomain ?? null)
        .includeZeroInDomain(options.includeZeroInDomain ?? true)
    )
    .color((color) =>
      color.valueAccessor((d) => d.category).domain(options.colorDomain ?? null)
    );
}

function getExtents(config: StackedAreaConfig<Datum, string>): number[][][] {
  return config.series.map((area) => area.map((d) => [d[0], d[1]]));
}

describe('a resolved stacked area config', () => {
  describe('valueIndices', () => {
    it('holds every index if every datum has an x value and the user sets no color domain', () => {
      expect(getBuilder().getConfig().valueIndices).toEqual([0, 1, 2, 3, 4]);
    });
    it('leaves out categories that are not in the domain set by the user', () => {
      const config = getBuilder({ colorDomain: ['a'] }).getConfig();
      expect(config.valueIndices).toEqual([0, 1, 2]);
    });
    it('leaves out data with no date', () => {
      [null, undefined, new Date('not a date')].forEach((date) => {
        const rows = [{ date, value: 9, category: 'b' }, ...data];
        const config = getBuilder({ rows }).getConfig();
        expect(config.valueIndices).toEqual([1, 2, 3, 4, 5]);
      });
    });
    it('leaves out data with no number if x is quantitative, and keeps 0', () => {
      const config = new VicStackedAreaConfigBuilder<NumberValue, string>()
        .data([0, null, 1, undefined, NaN])
        .xQuantitative((x) => x.valueAccessor((d) => d))
        .y((y) => y.valueAccessor(() => 1))
        .color((color) => color.valueAccessor(() => 'a'))
        .getConfig();
      expect(config.valueIndices).toEqual([0, 2]);
      expect(config.series[0].map((d) => d.data[0])).toEqual([0, 1]);
    });
  });

  describe('series', () => {
    it('stacks the categories, and counts missing data and null as 0', () => {
      expect(getExtents(getBuilder().getConfig())).toEqual([
        [
          [0, 1],
          [0, 2],
          [0, 3],
        ],
        [
          [1, 5],
          [2, 2],
          [3, 3],
        ],
      ]);
    });
    it('links each point to its x value and source datum', () => {
      const [, b] = getBuilder().getConfig().series;
      expect(b.map((d) => d.data[0])).toEqual([day(1), day(2), day(3)]);
      expect(b.map((d) => d.i)).toEqual([3, undefined, 4]);
    });
    it('is in order of x value if the data are not', () => {
      const rows = [data[2], data[0], data[1]];
      const [a] = getBuilder({ rows }).getConfig().series;
      expect(a.map((d) => d.data[0])).toEqual([day(1), day(2), day(3)]);
      expect(a.map((d) => d.i)).toEqual([1, 2, 0]);
    });
    it('is the same with and without data that have no x value', () => {
      const rows = [...data, { date: null, value: 100, category: 'a' }];
      const config = getBuilder({ rows }).getConfig();
      const expected = getBuilder().getConfig();
      expect(getExtents(config)).toEqual(getExtents(expected));
      expect(config.y.domain).toEqual(expected.y.domain);
    });
    it('uses the stack order set by the user', () => {
      const config = getBuilder().stackOrder(stackOrderReverse).getConfig();
      expect(getExtents(config).map(([point]) => point)).toEqual([
        [4, 5],
        [0, 4],
      ]);
    });
    it('uses the stack offset set by the user', () => {
      const config = getBuilder().stackOffset(stackOffsetExpand).getConfig();
      expect(getExtents(config).map(([point]) => point)).toEqual([
        [0, 0.2],
        [0.2, 1],
      ]);
    });
  });

  describe('seriesCategories', () => {
    it('is the color domain if the user sets no categorical order', () => {
      const config = getBuilder({ colorDomain: ['b', 'a'] }).getConfig();
      expect(config.seriesCategories).toEqual(['b', 'a']);
      expect(config.series.map(([point]) => point.i)).toEqual([3, 0]);
    });
    it('is the reverse of the categorical order, which is not changed', () => {
      const order = ['a', 'b'];
      const config = getBuilder().categoricalOrder(order).getConfig();
      expect(config.seriesCategories).toEqual(['b', 'a']);
      expect(config.series.map(([point]) => point.i)).toEqual([3, 0]);
      expect(order).toEqual(['a', 'b']);
      expect(config.color.domain).toEqual(['a', 'b']);
    });
  });

  describe('y.domain', () => {
    it('is the extent of the stack', () => {
      expect(getBuilder().getConfig().y.domain).toEqual([0, 5]);
    });
    it("is the user's domain if set", () => {
      const config = getBuilder({ yDomain: [-1, 20] }).getConfig();
      expect(config.y.domain).toEqual([-1, 20]);
    });
    it('is [0, 0] if nothing is stacked', () => {
      [true, false].forEach((includeZeroInDomain) => {
        [{ rows: [] }, { colorDomain: ['z'] }].forEach((options) => {
          const config = getBuilder({
            ...options,
            includeZeroInDomain,
          }).getConfig();
          expect(config.y.domain).toEqual([0, 0]);
        });
      });
    });
  });
});
