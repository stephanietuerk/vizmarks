/* eslint-disable @typescript-eslint/no-explicit-any */
import { VicGroupedBarsConfigBuilder } from './grouped-bars-builder';
import { GroupedBarsConfig } from './grouped-bars-config';

type Datum = { year: string; fruit: string; value: number };

function getNewConfig(): GroupedBarsConfig<Datum, string> {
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
    .getConfig();
}

describe('GroupedBarsConfig', () => {
  it('calls initPropertiesFromData once', () => {
    const initSpy = spyOn(
      GroupedBarsConfig.prototype as any,
      'initPropertiesFromData'
    );
    getNewConfig();
    expect(initSpy).toHaveBeenCalledTimes(1);
  });

  it('sets properties from the data', () => {
    const config = getNewConfig();
    expect(config.intraGroupPadding).toBe(0.2);
    expect(config.valueIndices).toEqual([0, 1, 2]);
    expect(config.hasNegativeValues).toBe(true);
    expect(config.barsKeyFunction(1)).toBe('banana-2020');
  });
});
