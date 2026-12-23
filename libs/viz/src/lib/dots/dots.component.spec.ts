/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ScaleContinuousNumeric, scaleLinear, scalePoint } from 'd3';
import {
  ChartLayoutService,
  VicChartConfigBuilder,
  VicChartModule,
  XyChartScalesService,
  XyChartScales,
} from '../charts';
import { NumberValue } from '../core/types/values';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { getDefined } from '../testing/get-defined';
import { VicDotsConfigBuilder } from './config/dots-builder';
import { DotsConfig } from './config/dots-config';
import { DotsComponent } from './dots.component';
import { VicDotsModule } from './dots.module';

type Datum = {
  rain: number;
  snow: number;
  state: string;
  year: number;
  other: string;
};

const testData = [
  { rain: 50, snow: 2, state: 'AL', year: 2020, other: 'a' },
  { rain: 54, snow: 1, state: 'AL', year: 2021, other: 'b' },
  { rain: 66, snow: 82, state: 'AK', year: 2020, other: 'c' },
  { rain: 45, snow: 53, state: 'AK', year: 2021, other: 'd' },
  { rain: 24, snow: 18, state: 'AZ', year: 2020, other: 'e' },
  { rain: 17, snow: 25, state: 'AZ', year: 2021, other: 'f' },
  { rain: 58, snow: 36, state: 'CA', year: 2020, other: 'g' },
  { rain: 66, snow: 50, state: 'CA', year: 2021, other: 'h' },
  { rain: 37, snow: 42, state: 'CO', year: 2020, other: 'i' },
  { rain: 49, snow: 63, state: 'CO', year: 2021, other: 'j' },
];

function getNewConfig(data: Datum[]): DotsConfig<Datum> {
  return new VicDotsConfigBuilder<Datum>()
    .data(data)
    .xQuantitative((x) => x.valueAccessor((d) => d.year))
    .yQuantitative((y) => y.valueAccessor((d) => d.rain))
    .radiusQuantitative((radius) =>
      radius.valueAccessor((d) => d.snow).range([1, 12])
    )
    .fillCategorical((fill) =>
      fill
        .valueAccessor((d) => d.state)
        .range(['red', 'blue', 'green', 'yellow', 'purple'])
    )
    .getConfig();
}

describe('DotsComponent', () => {
  let component: DotsComponent<Datum>;
  let fixture: ComponentFixture<DotsComponent<Datum>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [DotsComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        XyChartScalesService,
        chartPointerListenerProvider,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DotsComponent<Datum>);
    component = fixture.componentInstance;
  });

  describe('setChartScalesFromRanges', () => {
    beforeEach(() => {
      component.ranges = {
        x: [1, 2],
        y: [3, 4],
      } as any;
      spyOn(TestBed.inject(XyChartScalesService), 'updateScales');
      component.config = getNewConfig(testData);
      spyOn(component.config.x, 'scaleForRange').and.returnValue(
        'xScale' as any
      );
      spyOn(component.config.y, 'scaleForRange').and.returnValue(
        'yScale' as any
      );
    });
    it('calls x.scaleForRange once', () => {
      component.setChartScalesFromRanges(false);
      expect(component.config.x.scaleForRange).toHaveBeenCalledOnceWith([1, 2]);
    });
    it('calls y.scaleForRange once', () => {
      component.setChartScalesFromRanges(false);
      expect(component.config.y.scaleForRange).toHaveBeenCalledOnceWith([3, 4]);
    });
    it('calls updateScales once with the scales and their kinds', () => {
      component.setChartScalesFromRanges(false);
      expect(
        TestBed.inject(XyChartScalesService).updateScales
      ).toHaveBeenCalledOnceWith({
        x: 'xScale' as any,
        y: 'yScale' as any,
        kinds: { x: 'quantitative', y: 'quantitative' },
        useTransition: false,
      });
    });
  });

  describe('getMarksScales', () => {
    it("returns the chart's scales with the fill and radius scales of the config", () => {
      component.config = getNewConfig(testData);
      const chartScales: XyChartScales = {
        x: scaleLinear(),
        y: scaleLinear(),
        kinds: { x: 'quantitative', y: 'quantitative' },
        useTransition: true,
      };
      expect(component['getMarksScales'](chartScales)).toEqual({
        ...chartScales,
        fill: component.config.fill.scale,
        radius: component.config.radius.scale,
      });
    });
  });

  describe('drawMarks', () => {
    beforeEach(() => {
      component.scales = {} as any;
      spyOn(component, 'getTransitionDuration').and.returnValue(100);
      spyOn(component, 'drawDots');
      spyOn(component, 'updateDotElements');
    });
    it('calls getTransitionDuration once', () => {
      component.drawMarks();
      expect(component.getTransitionDuration).toHaveBeenCalledTimes(1);
    });
    it('calls drawDots once with the transitionDuration', () => {
      component.drawMarks();
      expect(component.drawDots).toHaveBeenCalledOnceWith(100);
    });
    it('calls updateDotElements once', () => {
      component.drawMarks();
      expect(component.updateDotElements).toHaveBeenCalledTimes(1);
    });
  });

  describe('scalesFitConfig', () => {
    beforeEach(() => {
      component.config = new VicDotsConfigBuilder<Datum>()
        .data(testData)
        .xQuantitative((x) => x.valueAccessor((d) => d.year))
        .yOrdinal((y) => y.valueAccessor((d) => d.state))
        .getConfig();
      component.scales = component['getMarksScales']({
        x: scaleLinear(),
        y: scalePoint(['AL', 'AK', 'AZ', 'CA', 'CO'], [0, 1]),
        kinds: { x: 'quantitative', y: 'ordinal' },
        useTransition: false,
      });
    });
    it('is true if each scale could have been made from the config', () => {
      expect(component['scalesFitConfig']()).toBeTrue();
    });
    it('is false if a continuous dimension has a band or point scale', () => {
      Object.assign(component.scales, {
        x: scalePoint(['2020', '2021'], [0, 1]),
      });
      expect(component['scalesFitConfig']()).toBeFalse();
    });
    it('is false if an ordinal dimension has a continuous scale', () => {
      Object.assign(component.scales, { y: scaleLinear() });
      expect(component['scalesFitConfig']()).toBeFalse();
    });
    it('is false if an ordinal scale has no position for a value in the domain', () => {
      Object.assign(component.scales, { y: scalePoint(['AL', 'AK'], [0, 1]) });
      expect(component['scalesFitConfig']()).toBeFalse();
    });
  });
});

@Component({
  selector: 'vic-test-rendered-dots',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-dots [config]="dotsConfig"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicDotsModule],
})
class RenderedDotsComponent<TDatum> {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .getConfig();
  dotsConfig: DotsConfig<TDatum>;
}

describe('DotsComponent in a chart', () => {
  it('applies the mix blend mode from the config to each dot, so that dots blend with each other', () => {
    const fixture = TestBed.createComponent(RenderedDotsComponent<Datum>);
    fixture.componentInstance.dotsConfig = new VicDotsConfigBuilder<Datum>()
      .data(testData)
      .xQuantitative((x) => x.valueAccessor((d) => d.year))
      .yQuantitative((y) => y.valueAccessor((d) => d.rain))
      .mixBlendMode('multiply')
      .getConfig();
    fixture.detectChanges();
    const marks: Element = fixture.nativeElement.querySelector(
      '[vic-primary-marks-dots]'
    );
    const dotGroups = Array.from(marks.querySelectorAll('.vic-dots-group'));
    expect(getComputedStyle(marks).mixBlendMode).toBe('normal');
    expect(dotGroups.length).toBe(testData.length);
    dotGroups.forEach((group) =>
      expect(getComputedStyle(group).mixBlendMode).toBe('multiply')
    );
  });

  describe('with data that has missing values', () => {
    type Row = {
      x: NumberValue;
      y: NumberValue;
      state: string;
      value: NumberValue;
    };
    const rows: Row[] = [
      { x: 1, y: 1, state: 'AL', value: 0 },
      { x: 2, y: 2, state: 'AK', value: null },
      { x: 3, y: 3, state: 'AZ', value: 10 },
    ];
    let fixture: ComponentFixture<RenderedDotsComponent<Row>>;

    function getBuilder(data: Row[] = rows): VicDotsConfigBuilder<Row> {
      return new VicDotsConfigBuilder<Row>()
        .data(data)
        .xQuantitative((x) => x.valueAccessor((d) => d.x))
        .yQuantitative((y) => y.valueAccessor((d) => d.y));
    }

    function draw(config: DotsConfig<Row>): void {
      fixture = TestBed.createComponent(RenderedDotsComponent<Row>);
      fixture.componentInstance.dotsConfig = config;
      fixture.detectChanges();
    }

    function getAttributes(selector: string, name: string): (string | null)[] {
      const elements: Element[] = Array.from(
        fixture.nativeElement.querySelectorAll(selector)
      );
      return elements.map((element) => element.getAttribute(name));
    }

    it('draws a dot without a numeric fill value in gray', () => {
      draw(
        getBuilder()
          .fillQuantitative((fill) =>
            fill.valueAccessor((d) => d.value).range(['white', 'red'])
          )
          .getConfig()
      );
      expect(getAttributes('circle', 'fill')).toEqual([
        'rgb(255, 255, 255)',
        'gray',
        'rgb(255, 0, 0)',
      ]);
    });

    it('draws a dot without a numeric fill value in the unknown color of the scale', () => {
      draw(
        getBuilder()
          .fillQuantitative((fill) =>
            fill
              .valueAccessor((d) => d.value)
              .range(['white', 'red'])
              .scaleFn(() => scaleLinear<string>().unknown('pink'))
          )
          .getConfig()
      );
      expect(getAttributes('circle', 'fill')[1]).toBe('pink');
    });

    it("calls the user's fill scale with a missing value", () => {
      draw(
        getBuilder()
          .fillQuantitative((fill) =>
            fill
              .valueAccessor((d) => d.value)
              .scale((value) => (value === null ? 'pink' : 'red'))
          )
          .getConfig()
      );
      expect(getAttributes('circle', 'fill')).toEqual(['red', 'pink', 'red']);
    });

    it('draws a dot without a numeric radius value with a radius of 0, or the unknown radius of the scale', () => {
      const getConfig = (
        scaleFn: () => ScaleContinuousNumeric<number, number>
      ) =>
        getBuilder()
          .radiusQuantitative((radius) =>
            radius
              .valueAccessor((d) => d.value)
              .range([2, 4])
              .scaleFn(scaleFn)
          )
          .getConfig();
      draw(getConfig(() => scaleLinear()));
      expect(getAttributes('circle', 'r')).toEqual(['2', '0', '4']);
      draw(getConfig(() => scaleLinear().unknown(7)));
      expect(getAttributes('circle', 'r')).toEqual(['2', '7', '4']);
    });

    it('does not draw rows that have no position', () => {
      draw(
        getBuilder([
          rows[0],
          { ...rows[1], x: null },
          { ...rows[1], y: NaN },
          rows[2],
        ])
          .datumClass((d) => d.state)
          .getConfig()
      );
      expect(getAttributes('.vic-dots-group', 'class')).toEqual([
        'vic-dots-group AL',
        'vic-dots-group AZ',
      ]);
      getAttributes('.vic-dots-group', 'transform').forEach((transform) =>
        expect(transform).not.toMatch(/undefined|NaN/)
      );
    });

    it('does not draw rows whose ordinal value is not in the domain', () => {
      draw(
        new VicDotsConfigBuilder<Row>()
          .data(rows)
          .xQuantitative((x) => x.valueAccessor((d) => d.x))
          .yOrdinal((y) => y.valueAccessor((d) => d.state).domain(['AL', 'AZ']))
          .datumClass((d) => d.state)
          .getConfig()
      );
      expect(getAttributes('.vic-dots-group', 'class')).toEqual([
        'vic-dots-group AL',
        'vic-dots-group AZ',
      ]);
    });

    it('gives the formatted positions, raw fill and radius values and drawn color of a dot in its interaction', () => {
      draw(
        new VicDotsConfigBuilder<Row>()
          .data(rows)
          .xQuantitative((x) =>
            x.valueAccessor((d) => d.x).formatSpecifier('.1f')
          )
          .yOrdinal((y) => y.valueAccessor((d) => d.state))
          .fillQuantitative((fill) =>
            fill.valueAccessor((d) => d.value).range(['white', 'red'])
          )
          .getConfig()
      );
      const dots: DotsComponent<Row> = fixture.debugElement.query(
        By.directive(DotsComponent)
      ).componentInstance;
      const dot = getDefined(dots.interactionFor(1));
      expect(dot.datum).toBe(rows[1]);
      expect(dot.formatted.x).toBe('2.0');
      expect(dot.formatted.y).toBe('AK');
      expect(dot.values.fill).toBeNull();
      expect(dot.values.radius).toBe('');
      expect(dot.color).toBe('gray');
    });
  });
});
