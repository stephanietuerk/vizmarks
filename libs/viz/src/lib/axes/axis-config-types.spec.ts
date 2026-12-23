import { scaleBand, scaleUtc, utcYear } from 'd3';
import { PositionScale } from '../core/types/scale';
import { VicXDateAxisConfig } from './date/date-axis-config';
import {
  VicXCategoricalAxisConfig,
  VicYCategoricalAxisConfig,
} from './categorical/categorical-axis-config';
import {
  VicXQuantitativeAxisConfig,
  VicYQuantitativeAxisConfig,
} from './quantitative/quantitative-axis-config';
import { getAxisPlacement } from './side/axis-side';
import { VicXDateAxisConfigBuilder } from './x-date/x-date-axis-builder';
import { XDateAxisComponent } from './x-date/x-date-axis.component';
import { VicXCategoricalAxisConfigBuilder } from './x-categorical/x-categorical-axis-builder';
import { XCategoricalAxisComponent } from './x-categorical/x-categorical-axis.component';
import { VicXQuantitativeAxisConfigBuilder } from './x-quantitative/x-quantitative-axis-builder';
import { XQuantitativeAxisComponent } from './x-quantitative/x-quantitative-axis.component';
import { VicYDateAxisConfigBuilder } from './y-date/y-date-axis-builder';
import { VicYCategoricalAxisConfigBuilder } from './y-categorical/y-categorical-axis-builder';
import { YCategoricalAxisComponent } from './y-categorical/y-categorical-axis.component';
import { VicYQuantitativeAxisConfigBuilder } from './y-quantitative-axis/y-quantitative-axis-builder';
import { YQuantitativeAxisComponent } from './y-quantitative-axis/y-quantitative-axis.component';

// The mistakes below must not compile. If one starts to compile, its @ts-expect-error fails the
//  test build. They are in a function that is never called, so none of them runs.
function refusedConfigs(): void {
  const names = new VicXCategoricalAxisConfigBuilder<string>().getConfig();
  const yNames = new VicYCategoricalAxisConfigBuilder<string>().getConfig();
  const numbers = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  const yNumbers = new VicYQuantitativeAxisConfigBuilder<number>().getConfig();
  const dateConfig = new VicXDateAxisConfigBuilder().getConfig();

  // @ts-expect-error: ticks are strings, the config shows numbers
  const numberNames: VicXCategoricalAxisConfig<number> = names;
  // @ts-expect-error: ticks are numbers, the config shows dates
  const dates: VicXDateAxisConfig = numbers;
  // @ts-expect-error: ticks are dates, the config shows numbers
  const numbersFromDates: VicXQuantitativeAxisConfig = dateConfig;
  // @ts-expect-error: a config for a y axis is not a config for an x axis
  const xNames: VicXCategoricalAxisConfig<string> = yNames;
  // @ts-expect-error: a config for an x axis is not a config for a y axis
  const yFromX: VicYQuantitativeAxisConfig<number> = numbers;
  // @ts-expect-error: a quantitative config is not a categorical config
  const categorical: VicYCategoricalAxisConfig<number> = yNumbers;
  // @ts-expect-error: a categorical config is not a quantitative config
  const quantitative: VicXQuantitativeAxisConfig<number> =
    new VicXCategoricalAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a quantitative axis cannot show strings
  const stringConfig: VicXQuantitativeAxisConfig<string> | undefined =
    undefined;
  // @ts-expect-error: nor can its builder
  new VicXQuantitativeAxisConfigBuilder<string>();
  // @ts-expect-error: a quantitative axis cannot show dates
  const dateQuantitative: VicXQuantitativeAxisConfig<Date> | undefined =
    undefined;
  // @ts-expect-error: nor can its builder
  new VicXQuantitativeAxisConfigBuilder<Date>();
  // @ts-expect-error: nor can its component
  const dateComponent: XQuantitativeAxisComponent<Date> | undefined = undefined;
  new VicXDateAxisConfigBuilder().ticks((t) =>
    // @ts-expect-error: the format function receives a Date
    t.format((d: number) => d.toFixed(1))
  );
  new VicXDateAxisConfigBuilder().ticks((t) =>
    // @ts-expect-error: values must be dates
    t.values([1, 2])
  );
  new VicXQuantitativeAxisConfigBuilder<number>().ticks((t) =>
    // @ts-expect-error: values must be of the tick type
    t.values([new Date()])
  );
  new VicXQuantitativeAxisConfigBuilder<number>().ticks((t) =>
    // @ts-expect-error: a time interval counts only dates
    t.count(utcYear)
  );
  // @ts-expect-error: an x axis is at the top or bottom
  new VicXCategoricalAxisConfigBuilder<string>().side('left');
  // @ts-expect-error: a y axis is at the left or right
  new VicYQuantitativeAxisConfigBuilder<number>().side('top');
  // @ts-expect-error: a config is never changed after it is made
  names.side = 'top';
  // @ts-expect-error: nor are its parts
  numbers.ticks.spacing = 10;

  return void [
    numberNames,
    dates,
    numbersFromDates,
    dateQuantitative,
    dateComponent,
    xNames,
    yFromX,
    categorical,
    quantitative,
    stringConfig,
  ];
}

// The same for the components, which take only the config of their side, kind and tick type. The
//  components are parameters, so none is made.
function refusedComponentConfigs(
  xCategorical: XCategoricalAxisComponent<string>,
  xCategoricalOfNumbers: XCategoricalAxisComponent<number>,
  xNumbers: XQuantitativeAxisComponent<number>,
  xDates: XDateAxisComponent,
  yNumbers: YQuantitativeAxisComponent<number>,
  yCategorical: YCategoricalAxisComponent<string>
): void {
  const names = new VicXCategoricalAxisConfigBuilder<string>().getConfig();
  const yNames = new VicYCategoricalAxisConfigBuilder<string>().getConfig();

  // The right config for each axis.
  xCategorical.config = names;
  xNumbers.config = new VicXQuantitativeAxisConfigBuilder().getConfig();
  xDates.config = new VicXDateAxisConfigBuilder().side('top').getConfig();
  yNumbers.config = new VicYQuantitativeAxisConfigBuilder<number>()
    .side('right')
    .getConfig();
  yCategorical.config = yNames;

  // @ts-expect-error: ticks are strings, the axis shows numbers
  xCategoricalOfNumbers.config = names;
  // @ts-expect-error: a quantitative config on a date axis
  xDates.config = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a date config on a quantitative axis
  xNumbers.config = new VicXDateAxisConfigBuilder().getConfig();
  // @ts-expect-error: a config for a y axis on an x axis
  xDates.config = new VicYDateAxisConfigBuilder().getConfig();
  // @ts-expect-error: a config for a y axis on an x axis
  xCategorical.config = yNames;
  // @ts-expect-error: a config for an x axis on a y axis
  yNumbers.config = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a quantitative config on a categorical axis
  xCategoricalOfNumbers.config =
    new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a categorical config on a quantitative axis
  xNumbers.config = new VicXCategoricalAxisConfigBuilder<number>().getConfig();
  // @ts-expect-error: a categorical config on a date axis
  xDates.config = new VicXCategoricalAxisConfigBuilder<Date>().getConfig();
  // @ts-expect-error: what an axis draws with is private
  void xCategorical.drawAxis;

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
    const config = new VicXCategoricalAxisConfigBuilder<string>()
      .ticks((t) => t.class((d) => d.slice(0, 1)))
      .getConfig();
    const tickClass: (d: string) => string = config.ticks.class;
    expect(tickClass('North')).toBe('N');
  });

  it('give the format function of a date axis a Date', () => {
    const config = new VicXDateAxisConfigBuilder()
      .ticks((t) => t.format((d) => String(d.getUTCFullYear())))
      .getConfig();
    const format = config.ticks.format;
    if (typeof format !== 'function') throw new Error('Expected a function');
    expect(format(new Date(Date.UTC(1975, 3, 1)))).toBe('1975');
  });

  it('give each config the kind and side of its builder', () => {
    expect(new VicXCategoricalAxisConfigBuilder<string>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'categorical', side: 'bottom' })
    );
    expect(new VicYCategoricalAxisConfigBuilder<string>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'categorical', side: 'left' })
    );
    expect(new VicXQuantitativeAxisConfigBuilder<number>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'quantitative', side: 'bottom' })
    );
    expect(new VicYQuantitativeAxisConfigBuilder<number>().getConfig()).toEqual(
      jasmine.objectContaining({ kind: 'quantitative', side: 'left' })
    );
    expect(new VicXDateAxisConfigBuilder().getConfig()).toEqual(
      jasmine.objectContaining({
        kind: 'date',
        side: 'bottom',
        marksClass: 'vic-axis-x-date',
      })
    );
    expect(new VicYDateAxisConfigBuilder().getConfig()).toEqual(
      jasmine.objectContaining({
        kind: 'date',
        side: 'left',
        marksClass: 'vic-axis-y-date',
      })
    );
  });
});
