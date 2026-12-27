import { stackOrderReverse } from 'd3';
import { getChartBars } from '../../bars/config/resolve-bars';
import { NumberValue } from '../../core/types/values';
import { VicStackedBarsConfigBuilder } from './stacked-bars-builder';
import { StackedBarsConfig } from './stacked-bars-config';

type Datum = { country: string; value: NumberValue; category: string };

const data: Datum[] = [
  { country: 'Sweden', value: 1, category: 'a' },
  { country: 'Finland', value: 2, category: 'a' },
  { country: 'Norway', value: 3, category: 'a' },
  { country: 'Sweden', value: 4, category: 'b' },
  { country: 'Norway', value: null, category: 'b' },
  { country: 'Sweden', value: -6, category: 'c' },
];

function getBuilder(
  options: {
    ordinalDomain?: string[];
    colorDomain?: string[];
    quantitativeDomain?: [number, number];
    includeZeroInDomain?: boolean;
  } = {}
): VicStackedBarsConfigBuilder<Datum, string> {
  return new VicStackedBarsConfigBuilder<Datum, string>()
    .data(data)
    .vertical((bars) =>
      bars
        .x((x) =>
          x
            .valueAccessor((d) => d.country)
            .domain(options.ordinalDomain ?? null)
        )
        .y((y) =>
          y
            .valueAccessor((d) => d.value)
            .domain(options.quantitativeDomain ?? null)
            .includeZeroInDomain(options.includeZeroInDomain ?? true)
        )
    )
    .color((color) =>
      color.valueAccessor((d) => d.category).domain(options.colorDomain ?? null)
    );
}

function getExtents(config: StackedBarsConfig<Datum, string>): number[][][] {
  return config.layout.series.map((bars) => bars.map((d) => [d[0], d[1]]));
}

describe('a resolved stacked bars config', () => {
  describe('valueIndices', () => {
    it('holds every index if the user sets no domains', () => {
      expect(
        getChartBars(getBuilder().build(), undefined).valueIndices
      ).toEqual([0, 1, 2, 3, 4, 5]);
    });
    it('leaves out ordinal values that are not in the domain set by the user', () => {
      const config = getBuilder({ ordinalDomain: ['Sweden'] }).build();
      expect(getChartBars(config, undefined).valueIndices).toEqual([0, 3, 5]);
    });
    it('leaves out categories that are not in the domain set by the user', () => {
      const config = getBuilder({ colorDomain: ['a'] }).build();
      expect(getChartBars(config, undefined).valueIndices).toEqual([0, 1, 2]);
    });
    it('leaves out a datum that is outside either domain', () => {
      const config = getBuilder({
        ordinalDomain: ['Sweden', 'Norway'],
        colorDomain: ['a'],
      }).build();
      expect(getChartBars(config, undefined).valueIndices).toEqual([0, 2]);
    });
  });

  describe('layout.series', () => {
    it('stacks positive values up and negative values down from zero, and counts missing data and null as 0', () => {
      expect(getExtents(getBuilder().build())).toEqual([
        [
          [0, 1],
          [0, 2],
          [0, 3],
        ],
        [
          [1, 5],
          [0, 0],
          [0, 0],
        ],
        [
          [-6, 0],
          [0, 0],
          [0, 0],
        ],
      ]);
    });
    it('links each bar to its source datum and ordinal value', () => {
      const [, b] = getBuilder().build().layout.series;
      expect(b.map((d) => d.i)).toEqual([3, undefined, 4]);
      expect(b.map((d) => d.ordinal)).toEqual(['Sweden', 'Finland', 'Norway']);
    });
    it('is in the order of the color domain', () => {
      const config = getBuilder({ colorDomain: ['b', 'a'] }).build();
      expect(config.color.domain).toEqual(['b', 'a']);
      expect(config.layout.series.map(([bar]) => bar.i)).toEqual([3, 0]);
    });
    it('uses the stack order set by the user', () => {
      const config = getBuilder({ colorDomain: ['a', 'b'] })
        .stackOrder(stackOrderReverse)
        .build();
      expect(getExtents(config).map(([bar]) => bar)).toEqual([
        [4, 5],
        [0, 4],
      ]);
    });
    it('uses the stack offset set by the user', () => {
      const config = getBuilder({ colorDomain: ['a', 'b'] })
        .stackOffset((series) =>
          series.forEach((bars) => bars.forEach((bar) => (bar[0] = -1)))
        )
        .build();
      expect(getExtents(config)[0]).toEqual([
        [-1, 1],
        [-1, 2],
        [-1, 3],
      ]);
    });
  });

  describe('quantitative.domain', () => {
    it('is the extent of the stack', () => {
      expect(getBuilder().build().quantitative.domain).toEqual([-6, 5]);
    });
    it("is the user's domain if set", () => {
      const config = getBuilder({ quantitativeDomain: [-1, 20] }).build();
      expect(config.quantitative.domain).toEqual([-1, 20]);
    });
    it('is [0, 0] if the domains set by the user exclude all of the data', () => {
      [true, false].forEach((includeZeroInDomain) => {
        [{ ordinalDomain: ['Denmark'] }, { colorDomain: ['z'] }].forEach(
          (domains) => {
            const config = getBuilder({
              ...domains,
              includeZeroInDomain,
            }).build();
            expect(config.quantitative.domain).toEqual([0, 0]);
          }
        );
      });
    });
  });

  it('uses the category and the ordinal value as the key of a bar', () => {
    expect(getBuilder().build().barKey(3)).toBe('b-Sweden');
  });
});
