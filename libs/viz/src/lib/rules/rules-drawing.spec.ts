import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  BarsConfig,
  DataValue,
  DotsConfig,
  PositionScale,
  RulesConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicDotsConfigBuilder,
  VicDotsModule,
  VicRulesConfigBuilder,
  VicRulesModule,
  XyChartComponent,
  XyChartScales,
  XyChartScalesService,
} from 'vizmarks';

interface Datum {
  name: string;
  value: number;
  date: Date;
}

const data: Datum[] = [
  { name: 'alpha', value: 2, date: new Date(Date.UTC(2000, 0, 1)) },
  { name: 'beta', value: 8, date: new Date(Date.UTC(2010, 0, 1)) },
  { name: 'gamma', value: 5, date: new Date(Date.UTC(2020, 0, 1)) },
];

const middleDate = new Date(Date.UTC(2005, 0, 1));

/** Draws rules over dots, whose ordinal dimensions make point scales, or over bars, whose ordinal dimension makes a band scale. */
@Component({
  selector: 'vic-test-rules-drawing',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (barsConfig(); as bars) {
          <svg:g vic-primary-marks-bars [config]="bars"></svg:g>
        } @else if (dotsConfig(); as dots) {
          <svg:g vic-primary-marks-dots [config]="dots"></svg:g>
        }
        @if (rulesConfig(); as rules) {
          <svg:g vic-rules [config]="rules"></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicBarsModule, VicDotsModule, VicRulesModule],
})
class RulesHostComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
  barsConfig = signal<BarsConfig<Datum, string> | null>(null);
  dotsConfig = signal<DotsConfig<Datum, string, string> | null>(null);
  rulesConfig = signal<RulesConfig<DataValue> | null>(null);
}

function dotsOf(
  x: 'quantitative' | 'date' | 'ordinal',
  y: 'quantitative' | 'date'
): DotsConfig<Datum, string, string> {
  const builder = new VicDotsConfigBuilder<Datum>().data(data);
  if (x === 'quantitative') {
    builder.xQuantitative((d) => d.valueAccessor((r) => r.value));
  } else if (x === 'date') {
    builder.xDate((d) => d.valueAccessor((r) => r.date));
  } else {
    builder.xOrdinal((d) => d.valueAccessor((r) => r.name));
  }
  if (y === 'quantitative') {
    builder.yQuantitative((d) => d.valueAccessor((r) => r.value));
  } else {
    builder.yDate((d) => d.valueAccessor((r) => r.date));
  }
  return builder.getConfig();
}

function barsOf(
  orientation: 'horizontal' | 'vertical'
): BarsConfig<Datum, string> {
  const builder = new VicBarsConfigBuilder<Datum, string>().data(data);
  if (orientation === 'horizontal') {
    builder.horizontal((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.value))
        .y((y) => y.valueAccessor((d) => d.name))
    );
  } else {
    builder.vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.name))
        .y((y) => y.valueAccessor((d) => d.value))
    );
  }
  return builder.getConfig();
}

describe('RulesComponent drawing', () => {
  let fixture: ComponentFixture<RulesHostComponent>;
  let host: RulesHostComponent;
  let scalesService: XyChartScalesService;

  beforeEach(() => {
    fixture = TestBed.createComponent(RulesHostComponent);
    host = fixture.componentInstance;
  });

  async function draw(
    marks: {
      dots?: DotsConfig<Datum, string, string>;
      bars?: BarsConfig<Datum, string>;
    },
    rules: RulesConfig<DataValue>
  ): Promise<void> {
    host.dotsConfig.set(marks.dots ?? null);
    host.barsConfig.set(marks.bars ?? null);
    host.rulesConfig.set(rules);
    fixture.detectChanges();
    scalesService = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(XyChartScalesService);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }

  function scales(): XyChartScales {
    const current = scalesService.scales();
    if (current === null) {
      throw new Error('The chart has no scales.');
    }
    return current;
  }

  function groups(): SVGGElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('.vic-rules-group')
    );
  }

  /** The translation of each rule's group, as [x, y]. */
  function translations(): [number, number][] {
    return groups().map((g) => {
      const match = /translate\(([-\d.e]+), ([-\d.e]+)\)/.exec(
        g.getAttribute('transform') ?? ''
      );
      if (match === null) {
        throw new Error(`No translation in ${g.getAttribute('transform')}`);
      }
      return [Number(match[1]), Number(match[2])];
    });
  }

  function position(scale: PositionScale<DataValue>, value: DataValue): number {
    const result = scale(value);
    if (result === undefined) {
      throw new Error(`The scale has no position for ${String(value)}.`);
    }
    return result;
  }

  function bandwidth(scale: PositionScale<DataValue>): number {
    if (scale.bandwidth === undefined) {
      throw new Error('The scale is not a band scale.');
    }
    return scale.bandwidth();
  }

  function rules(
    orientation: 'horizontal' | 'vertical',
    values: DataValue[],
    bandPosition?: 'start' | 'center' | 'end'
  ): RulesConfig<DataValue> {
    const builder = new VicRulesConfigBuilder<DataValue>()
      .orientation(orientation)
      .data(values);
    if (bandPosition) {
      builder.bandPosition(bandPosition);
    }
    return builder.getConfig();
  }

  describe('on a quantitative scale', () => {
    it('draws a vertical rule at the value on the x scale', async () => {
      await draw(
        { dots: dotsOf('quantitative', 'quantitative') },
        rules('vertical', [5])
      );
      expect(translations()).toEqual([
        [position(scales().x, 5), scales().y.range()[0]],
      ]);
    });

    it('draws a horizontal rule at the value on the y scale', async () => {
      await draw(
        { dots: dotsOf('quantitative', 'quantitative') },
        rules('horizontal', [5])
      );
      expect(translations()).toEqual([
        [scales().x.range()[0], position(scales().y, 5)],
      ]);
    });

    it('labels a rule with its number', async () => {
      await draw(
        { dots: dotsOf('quantitative', 'quantitative') },
        new VicRulesConfigBuilder<DataValue>()
          .orientation('vertical')
          .data([5])
          .labels()
          .getConfig()
      );
      expect(
        fixture.nativeElement.querySelector('.vic-rules-label').textContent
      ).toBe('5');
    });
  });

  describe('on a date scale', () => {
    it('draws a vertical rule at the date on the x scale', async () => {
      await draw(
        { dots: dotsOf('date', 'date') },
        rules('vertical', [middleDate])
      );
      expect(translations()).toEqual([
        [position(scales().x, middleDate), scales().y.range()[0]],
      ]);
    });

    it('draws a horizontal rule at the date on the y scale', async () => {
      await draw(
        { dots: dotsOf('date', 'date') },
        rules('horizontal', [middleDate])
      );
      expect(translations()).toEqual([
        [scales().x.range()[0], position(scales().y, middleDate)],
      ]);
    });

    it('labels a rule with its date as a string', async () => {
      await draw(
        { dots: dotsOf('date', 'date') },
        new VicRulesConfigBuilder<DataValue>()
          .orientation('vertical')
          .data([middleDate])
          .labels()
          .getConfig()
      );
      expect(
        fixture.nativeElement.querySelector('.vic-rules-label').textContent
      ).toBe(`${middleDate}`);
    });
  });

  describe('on an ordinal band scale', () => {
    const shares = { start: 0, center: 0.5, end: 1 };

    (['start', 'center', 'end'] as const).forEach((bandPosition) => {
      it(`draws a horizontal rule at the ${bandPosition} of the band of its value on the y scale`, async () => {
        await draw(
          { bars: barsOf('horizontal') },
          rules('horizontal', ['beta'], bandPosition)
        );
        const y = scales().y;
        expect(translations()).toEqual([
          [
            scales().x.range()[0],
            position(y, 'beta') + bandwidth(y) * shares[bandPosition],
          ],
        ]);
      });

      it(`draws a vertical rule at the ${bandPosition} of the band of its value on the x scale`, async () => {
        await draw(
          { bars: barsOf('vertical') },
          rules('vertical', ['beta'], bandPosition)
        );
        const x = scales().x;
        expect(translations()).toEqual([
          [
            position(x, 'beta') + bandwidth(x) * shares[bandPosition],
            scales().y.range()[0],
          ],
        ]);
      });
    });

    it('draws a rule at the center of the band if no band position is set', async () => {
      await draw({ bars: barsOf('horizontal') }, rules('horizontal', ['beta']));
      const y = scales().y;
      expect(translations()[0][1]).toBe(position(y, 'beta') + bandwidth(y) / 2);
    });

    it('does not draw a rule whose value is not in the domain, and draws the others', async () => {
      await draw(
        { bars: barsOf('horizontal') },
        rules('horizontal', ['beta', 'zeta'], 'start')
      );
      expect(groups().length).toBe(1);
      expect(translations()[0][1]).toBe(position(scales().y, 'beta'));
    });

    it('labels a rule with its value', async () => {
      await draw(
        { bars: barsOf('horizontal') },
        new VicRulesConfigBuilder<DataValue>()
          .orientation('horizontal')
          .data(['beta'])
          .labels()
          .getConfig()
      );
      expect(
        fixture.nativeElement.querySelector('.vic-rules-label').textContent
      ).toBe('beta');
    });

    it('draws nothing if no value is of a type in the domain, as when the config and the scales are out of step', async () => {
      await draw({ bars: barsOf('horizontal') }, rules('horizontal', [5]));
      expect(groups().length).toBe(0);
    });
  });

  describe('on an ordinal point scale', () => {
    it('draws a rule on the point of its value, whatever the band position', async () => {
      await draw(
        { dots: dotsOf('ordinal', 'quantitative') },
        rules('vertical', ['beta'], 'end')
      );
      expect(scales().kinds.x).toBe('ordinal');
      expect(translations()).toEqual([
        [position(scales().x, 'beta'), scales().y.range()[0]],
      ]);
    });
  });
});

// The mistakes below must not compile. If one starts to compile, its @ts-expect-error fails the
//  test build. They are in a function that is never called, so none of them runs.
function refusedRules(): void {
  // @ts-expect-error: a rule value is a number, a string or a date
  new VicRulesConfigBuilder<boolean>();
  // @ts-expect-error: the values of a rules config of numbers are numbers
  new VicRulesConfigBuilder<number>().data(['beta']);
}

describe('rules config types', () => {
  it('refuse rules of an unsupported type at compile time', () => {
    expect(refusedRules).toBeDefined();
  });
});
