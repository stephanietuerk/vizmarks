import { getChartBars } from '../../bars/config/resolve-bars';
import { VicGroupedBarsConfigBuilder } from './grouped-bars-builder';
import { GroupedBarsConfig } from './grouped-bars-config';

type Datum = { year: string; fruit: string; value: number };

function getConfig(): GroupedBarsConfig<Datum, string> {
  return new VicGroupedBarsConfigBuilder<Datum, string>()
    .data([
      { year: '2020', fruit: 'apple', value: 1 },
      { year: '2020', fruit: 'banana', value: -2 },
      { year: '2021', fruit: 'apple', value: 3 },
      { year: '2021', fruit: 'cherry', value: 4 },
    ])
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.year))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .color((color) =>
      color.valueAccessor((d) => d.fruit).domain(['apple', 'banana'])
    )
    .intraGroupPadding(0.2)
    .build();
}

describe('a resolved grouped bars config', () => {
  it('has a layout with the color domain as its groups', () => {
    expect(getConfig().layout).toEqual({
      kind: 'grouped',
      groups: ['apple', 'banana'],
      intraGroupPadding: 0.2,
    });
  });

  it('has a bar for every datum whose ordinal value and category are in their domains', () => {
    expect(getChartBars(getConfig(), undefined).valueIndices).toEqual([
      0, 1, 2,
    ]);
  });

  it('takes the quantitative domain from all of the values', () => {
    expect(getConfig().quantitative.domain).toEqual([-2, 4]);
    expect(getConfig().hasNegativeValues).toBeTrue();
  });

  it('uses the category and the ordinal value as the key of a bar', () => {
    expect(getConfig().barKey(1)).toBe('banana-2020');
  });

  it('holds the spec that the user built', () => {
    const { spec } = getConfig();
    expect(spec.marksClass).toBe('vic-grouped-bars');
    expect(spec.layout).toEqual({ kind: 'grouped', intraGroupPadding: 0.2 });
  });
});
