import { scaleBand, scaleUtc } from 'd3';
import { PositionScale } from '../core/types/scale';
import {
  VicXOrdinalAxisConfig,
  VicYOrdinalAxisConfig,
} from './ordinal/ordinal-axis-config';
import {
  VicXQuantitativeAxisConfig,
  VicYQuantitativeAxisConfig,
} from './quantitative/quantitative-axis-config';
import { getAxisPlacement } from './side/axis-side';
import { VicXOrdinalAxisConfigBuilder } from './x-ordinal/x-ordinal-axis-builder';
import { XOrdinalAxisComponent } from './x-ordinal/x-ordinal-axis.component';
import { VicXQuantitativeAxisConfigBuilder } from './x-quantitative/x-quantitative-axis-builder';
import { XQuantitativeAxisComponent } from './x-quantitative/x-quantitative-axis.component';
import { VicYOrdinalAxisConfigBuilder } from './y-ordinal/y-ordinal-axis-builder';
import { YOrdinalAxisComponent } from './y-ordinal/y-ordinal-axis.component';
import { VicYQuantitativeAxisConfigBuilder } from './y-quantitative-axis/y-quantitative-axis-builder';
import { YQuantitativeAxisComponent } from './y-quantitative-axis/y-quantitative-axis.component';

// The mistakes below must not compile. If one starts to compile, its @ts-expect-error fails the
//  test build. They are in a function that is never called, so none of them runs.
function refusedConfigs(): void {
  const names = new VicXOrdinalAxisConfigBuilder<string>().getConfig();
  const yNames = new VicYOrdinalAxisConfigBuilder<string>().getConfig();
  const numbers = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  const yNumbers = new VicYQuantitativeAxisConfigBuilder<number>().getConfig();

  // @ts-expect-error: ticks are strings, the config shows numbers
  const numberNames: VicXOrdinalAxisConfig<number> = names;
  // @ts-expect-error: ticks are numbers, the config shows dates
  const dates: VicXQuantitativeAxisConfig<Date> = numbers;
  // @ts-expect-error: a config for a y axis is not a config for an x axis
  const xNames: VicXOrdinalAxisConfig<string> = yNames;
  // @ts-expect-error: a config for an x axis is not a config for a y axis
  const yFromX: VicYQuantitativeAxisConfig<number> = numbers;
  // @ts-expect-error: a quantitative config is not an ordinal config
  const ordinal: VicYOrdinalAxisConfig<number> = yNumbers;
  // @ts-expect-error: an ordinal config is not a quantitative config
  const quantitative: VicXQuantitativeAxisConfig<number> =
    new VicXOrdinalAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a quantitative axis cannot show strings
  const stringConfig: VicXQuantitativeAxisConfig<string> | undefined =
    undefined;
  // @ts-expect-error: nor can its builder
  new VicXQuantitativeAxisConfigBuilder<string>();
  new VicXQuantitativeAxisConfigBuilder<Date>().ticks((t) =>
    // @ts-expect-error: the format function receives a Date
    t.format((d: number) => d.toFixed(1))
  );
  new VicXQuantitativeAxisConfigBuilder<Date>().ticks((t) =>
    // @ts-expect-error: values must be of the tick type
    t.values([1, 2])
  );
  // @ts-expect-error: an x axis is at the top or bottom
  new VicXOrdinalAxisConfigBuilder<string>().side('left');
  // @ts-expect-error: a y axis is at the left or right
  new VicYQuantitativeAxisConfigBuilder<number>().side('top');
  // @ts-expect-error: a config is never changed after it is made
  names.side = 'top';
  // @ts-expect-error: nor are its parts
  numbers.ticks.spacing = 10;

  return void [
    numberNames,
    dates,
    xNames,
    yFromX,
    ordinal,
    quantitative,
    stringConfig,
  ];
}

// The same for the components, which take only the config of their side, kind and tick type. The
//  components are parameters, so none is made.
function refusedComponentConfigs(
  xOrdinal: XOrdinalAxisComponent<string>,
  xOrdinalOfNumbers: XOrdinalAxisComponent<number>,
  xDates: XQuantitativeAxisComponent<Date>,
  yNumbers: YQuantitativeAxisComponent<number>,
  yOrdinal: YOrdinalAxisComponent<string>
): void {
  const names = new VicXOrdinalAxisConfigBuilder<string>().getConfig();
  const yNames = new VicYOrdinalAxisConfigBuilder<string>().getConfig();

  // The right config for each axis.
  xOrdinal.config = names;
  xDates.config = new VicXQuantitativeAxisConfigBuilder<Date>().getConfig();
  yNumbers.config = new VicYQuantitativeAxisConfigBuilder<number>()
    .side('right')
    .getConfig();
  yOrdinal.config = yNames;

  // @ts-expect-error: ticks are strings, the axis shows numbers
  xOrdinalOfNumbers.config = names;
  // @ts-expect-error: ticks are numbers, the axis shows dates
  xDates.config = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a config for a y axis on an x axis
  xOrdinal.config = yNames;
  // @ts-expect-error: a config for an x axis on a y axis
  yNumbers.config = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a quantitative config on an ordinal axis
  xOrdinalOfNumbers.config =
    new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: an ordinal config on a quantitative axis
  xDates.config = new VicXOrdinalAxisConfigBuilder<Date>().getConfig();
  // @ts-expect-error: what an axis draws with is private
  void xOrdinal.drawAxis;

  // The D3 axis keeps the tick type of the scale.
  const band: PositionScale<string> = scaleBand<string>();
  const bandTicks: string[] | null = getAxisPlacement('left')
    .createAxis(band)
    .tickValues();
  const utc: PositionScale<Date> = scaleUtc();
  // @ts-expect-error: an axis made from a date scale does not have number ticks
  const wrongTicks: number[] | null = getAxisPlacement('bottom')
    .createAxis(utc)
    .tickValues();

  return void [bandTicks, wrongTicks];
}

describe('the axis config types', () => {
  it('refuse the mistakes in refusedConfigs when the tests compile', () => {
    expect(refusedConfigs).toBeDefined();
  });

  it('refuse the mistakes in refusedComponentConfigs when the tests compile', () => {
    expect(refusedComponentConfigs).toBeDefined();
  });

  it('carry the tick type into the parts of the config', () => {
    const config = new VicXOrdinalAxisConfigBuilder<string>()
      .ticks((t) => t.class((d) => d.slice(0, 1)))
      .getConfig();
    const tickClass: (d: string) => string = config.ticks.class;
    expect(tickClass('North')).toBe('N');
  });

  it('give each config the kind and side of its builder', () => {
    expect(new VicXOrdinalAxisConfigBuilder<string>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'ordinal', side: 'bottom' })
    );
    expect(new VicYOrdinalAxisConfigBuilder<string>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'ordinal', side: 'left' })
    );
    expect(new VicXQuantitativeAxisConfigBuilder<number>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'quantitative', side: 'bottom' })
    );
    expect(new VicYQuantitativeAxisConfigBuilder<number>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'quantitative', side: 'left' })
    );
  });
});
