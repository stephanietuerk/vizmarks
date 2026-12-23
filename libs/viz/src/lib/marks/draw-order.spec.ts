/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  XQuantitativeAxisComponent,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  YOrdinalAxisComponent,
  VicYOrdinalAxisConfigBuilder,
} from '../axes';
import { BarsComponent, VicBarsConfigBuilder, VicBarsModule } from '../bars';
import {
  ChartLayoutService,
  MapChartComponent,
  MapChartScalesService,
  VicChartConfigBuilder,
  VicChartModule,
  XyChartComponent,
  XyChartScalesService,
} from '../charts';
import {
  GeographiesComponent,
  VicGeographiesConfigBuilder,
  VicGeographiesModule,
} from '../geographies';
import { VicMapLegendModule } from '../map-legend';
import { VicXyBackgroundModule } from '../xy-background';

/**
 * Pins how many times projected marks and axes draw, in what order, with which scales,
 *  and with what transition duration, for the ways that state changes reach them.
 *
 * A marks component that needs two draws in one change detection pass (an immediate one for
 *  new ranges, then a transitioned one for its new config) would lose one of them if scale
 *  or range updates were delivered by an effect, which coalesces writes.
 */

const margin = { top: 10, right: 20, bottom: 30, left: 40 };

function chartConfig(width: number, duration = 250) {
  return new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(width)
    .maxHeight(400)
    .margin(margin)
    .transitionDuration(duration)
    .getConfig();
}

function barsConfig(max: number) {
  return new VicBarsConfigBuilder<{ value: number; name: string }, string>()
    .data([
      { value: 1, name: 'a' },
      { value: max, name: 'b' },
    ])
    .horizontal((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.value))
        .y((y) => y.valueAccessor((d) => d.name))
    )
    .getConfig();
}

function xAxisConfig(count: number) {
  return new VicXQuantitativeAxisConfigBuilder<number>()
    .ticks((ticks) => ticks.count(count))
    .getConfig();
}

@Component({
  selector: 'vic-test-wrapped-axis',
  template: `<svg:g vic-x-quantitative-axis [config]="config"></svg:g>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicXyAxisModule],
})
class WrappedAxisComponent {
  config = xAxisConfig(5);
}

@Component({
  selector: 'vic-test-wrapped-axis-chart',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="barsConfig"></svg:g>
        <vic-test-wrapped-axis></vic-test-wrapped-axis>
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicBarsModule, VicChartModule, WrappedAxisComponent],
})
class WrappedAxisChartComponent {
  chartConfig = chartConfig(600);
  barsConfig = barsConfig(10);
}

@Component({
  selector: 'vic-test-xy-draw-order',
  template: `
    <vic-xy-chart [config]="chartConfig()">
      <ng-container svg-elements>
        <svg:g vic-xy-background></svg:g>
        <svg:g vic-x-quantitative-axis [config]="xAxisConfig()"></svg:g>
        <svg:g vic-primary-marks-bars [config]="barsConfig()"></svg:g>
        <svg:g vic-y-ordinal-axis [config]="yAxisConfig"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    VicBarsModule,
    VicChartModule,
    VicXyAxisModule,
    VicXyBackgroundModule,
  ],
})
class XyDrawOrderComponent {
  chartConfig = signal(chartConfig(600));
  barsConfig = signal(barsConfig(10));
  xAxisConfig = signal(xAxisConfig(5));
  yAxisConfig = new VicYOrdinalAxisConfigBuilder<string>().getConfig();
}

describe('draw order in an XyChart', () => {
  let fixture: ComponentFixture<XyDrawOrderComponent>;
  let host: XyDrawOrderComponent;
  let draws: string[];

  function logDraws(component: any, name: string): void {
    const drawMarks = component.prototype.drawMarks;
    spyOn(component.prototype, 'drawMarks').and.callFake(function (this: any) {
      const { x } = this.scales;
      const ticks =
        name === 'x-axis' ? ` ticks=${this.config.ticks.count}` : '';
      draws.push(
        `${name} range=${x.range()[1]} domain=${x.domain()[1]} ` +
          `duration=${this.getTransitionDuration()}${ticks}`
      );
      drawMarks.call(this);
    });
  }

  function takeDraws(): string[] {
    return draws.splice(0);
  }

  function backgroundWidth(): string {
    return fixture.nativeElement
      .querySelector('.vic-xy-background rect, rect.vic-xy-background')
      .getAttribute('width');
  }

  beforeEach(() => {
    draws = [];
    logDraws(BarsComponent, 'bars');
    logDraws(XQuantitativeAxisComponent, 'x-axis');
    logDraws(YOrdinalAxisComponent, 'y-axis');
    fixture = TestBed.createComponent(XyDrawOrderComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('draws everything within the first change detection pass', () => {
    expect(takeDraws()).toEqual([
      'x-axis range=580 domain=10 duration=250 ticks=5',
      'bars range=580 domain=10 duration=250',
      'y-axis range=580 domain=10 duration=250',
    ]);
    expect(fixture.nativeElement.querySelectorAll('.vic-bars-bar').length).toBe(
      2
    );
    expect(backgroundWidth()).toBe('540');
  });

  it('redraws without a transition when only the ranges change', () => {
    takeDraws();
    host.chartConfig.set(chartConfig(500));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'x-axis range=480 domain=10 duration=0 ticks=5',
      'bars range=480 domain=10 duration=0',
      'y-axis range=480 domain=10 duration=0',
    ]);
    expect(backgroundWidth()).toBe('440');
  });

  it('redraws with a transition when only the marks config changes', () => {
    takeDraws();
    host.barsConfig.set(barsConfig(20));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'x-axis range=580 domain=20 duration=250 ticks=5',
      'bars range=580 domain=20 duration=250',
      'y-axis range=580 domain=20 duration=250',
    ]);
  });

  it('snaps to new ranges before transitioning to new data when both change', () => {
    takeDraws();
    host.chartConfig.set(chartConfig(500));
    host.barsConfig.set(barsConfig(20));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'x-axis range=480 domain=10 duration=0 ticks=5',
      'bars range=480 domain=10 duration=0',
      'y-axis range=480 domain=10 duration=0',
      'x-axis range=480 domain=20 duration=250 ticks=5',
      'bars range=480 domain=20 duration=250',
      'y-axis range=480 domain=20 duration=250',
    ]);
  });

  it('redraws an axis for its own config and for each scales update', () => {
    takeDraws();
    host.barsConfig.set(barsConfig(20));
    host.xAxisConfig.set(xAxisConfig(8));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'x-axis range=580 domain=10 duration=250 ticks=8',
      'x-axis range=580 domain=20 duration=250 ticks=8',
      'bars range=580 domain=20 duration=250',
      'y-axis range=580 domain=20 duration=250',
    ]);
  });

  it('does not redraw when a chart config change leaves the ranges alone', () => {
    takeDraws();
    host.chartConfig.set(chartConfig(600, 500));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([]);
  });

  // What a container resize does: the ranges change while no input of the host changes.
  it("updates an axis's host bindings when ranges change outside of change detection", () => {
    const layout = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartLayoutService);
    const axis = fixture.nativeElement.querySelector(
      '[vic-x-quantitative-axis]'
    );
    expect(axis.getAttribute('transform')).toBe('translate(0, 370)');
    layout.setConfig({
      ...(layout.config() as NonNullable<ReturnType<typeof layout.config>>),
      height: 300,
    });
    fixture.detectChanges();
    expect(axis.getAttribute('transform')).toBe('translate(0, 270)');
  });

  it("updates an axis's host bindings when scales are updated directly", () => {
    const scales = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(XyChartScalesService);
    const axis = fixture.nativeElement.querySelector(
      '[vic-x-quantitative-axis]'
    );
    const y = (scales.scales() as any).y.copy().range([200, 10]);
    scales.updateScales({ y });
    fixture.detectChanges();
    expect(axis.getAttribute('transform')).toBe('translate(0, 200)');
  });

  it('redraws synchronously for every updateScales call, even an unchanged one', () => {
    const scales = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(XyChartScalesService);
    takeDraws();
    scales.updateScales({ useTransition: false });
    expect(takeDraws()).toEqual([
      'x-axis range=580 domain=10 duration=0 ticks=5',
      'bars range=580 domain=10 duration=0',
      'y-axis range=580 domain=10 duration=0',
    ]);
    scales.updateScales({ useTransition: false });
    expect(takeDraws()).toEqual([
      'x-axis range=580 domain=10 duration=0 ticks=5',
      'bars range=580 domain=10 duration=0',
      'y-axis range=580 domain=10 duration=0',
    ]);
  });
});

describe('an axis declared by an OnPush component inside an XyChart', () => {
  it('updates its host bindings when ranges change', () => {
    const fixture = TestBed.createComponent(WrappedAxisChartComponent);
    fixture.detectChanges();
    const layout = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartLayoutService);
    const axis = fixture.nativeElement.querySelector(
      '[vic-x-quantitative-axis]'
    );
    expect(axis.getAttribute('transform')).toBe('translate(0, 370)');
    layout.setConfig({
      ...(layout.config() as NonNullable<ReturnType<typeof layout.config>>),
      height: 300,
    });
    fixture.detectChanges();
    expect(axis.getAttribute('transform')).toBe('translate(0, 270)');
  });
});

function square(name: string, x: number) {
  return {
    type: 'Feature',
    properties: { name },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [x, 0],
          [x, 1],
          [x + 1, 1],
          [x + 1, 0],
          [x, 0],
        ],
      ],
    },
  } as any;
}

function geographiesConfig(max: number) {
  const features = [square('a', 0), square('b', 1)];
  return new VicGeographiesConfigBuilder<
    { value: number; name: string },
    { name: string }
  >()
    .boundary({ type: 'FeatureCollection', features } as any)
    .featureIndexAccessor((d) => d.properties.name)
    .attributeDataLayer((layer) =>
      layer
        .geographies(features)
        .data([
          { value: 1, name: 'a' },
          { value: max, name: 'b' },
        ])
        .geographyIndexAccessor((d) => d.name)
        .equalValueRangesBins((bins) =>
          bins.valueAccessor((d) => d.value).numBins(2)
        )
    )
    .getConfig();
}

@Component({
  selector: 'vic-test-map-draw-order',
  template: `
    <vic-map-chart [config]="chartConfig()">
      <vic-map-legend
        html-elements-before
        [width]="200"
        [height]="20"
      ></vic-map-legend>
      <svg:g
        vic-primary-marks-geographies
        svg-elements
        [config]="geographiesConfig()"
      ></svg:g>
    </vic-map-chart>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [VicChartModule, VicGeographiesModule, VicMapLegendModule],
})
class MapDrawOrderComponent {
  chartConfig = signal(chartConfig(600));
  geographiesConfig = signal(geographiesConfig(10));
}

describe('draw order in a MapChart', () => {
  let fixture: ComponentFixture<MapDrawOrderComponent>;
  let host: MapDrawOrderComponent;
  let draws: string[];

  function takeDraws(): string[] {
    return draws.splice(0);
  }

  beforeEach(() => {
    draws = [];
    const drawMarks = GeographiesComponent.prototype.drawMarks;
    spyOn(GeographiesComponent.prototype, 'drawMarks').and.callFake(function (
      this: any
    ) {
      draws.push(
        `geographies range=${this.ranges.x[1]} ` +
          `domain=${this.attributeDataScale?.domain()} ` +
          `duration=${this.getTransitionDuration()}`
      );
      drawMarks.call(this);
    });
    fixture = TestBed.createComponent(MapDrawOrderComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('draws the map and its legend within the first change detection pass', () => {
    expect(takeDraws()).toEqual([
      'geographies range=580 domain=1,10 duration=250',
    ]);
    expect(
      fixture.nativeElement.querySelector('vic-discontinuous-legend')
    ).not.toBeNull();
  });

  it('redraws once when only the ranges change', () => {
    takeDraws();
    host.chartConfig.set(chartConfig(500));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'geographies range=480 domain=1,10 duration=250',
    ]);
  });

  it('redraws for the new ranges and then the new data when both change', () => {
    takeDraws();
    host.chartConfig.set(chartConfig(500));
    host.geographiesConfig.set(geographiesConfig(20));
    fixture.detectChanges();
    expect(takeDraws()).toEqual([
      'geographies range=480 domain=1,10 duration=250',
      'geographies range=480 domain=1,20 duration=250',
    ]);
  });

  it('redraws synchronously for every attribute properties update, even an unchanged one', () => {
    const scales: MapChartScalesService<any> = fixture.debugElement
      .query(By.directive(MapChartComponent))
      .injector.get(MapChartScalesService);
    takeDraws();
    scales.updateAttributeProperties(scales.attributeProperties());
    expect(takeDraws()).toEqual([
      'geographies range=580 domain=1,10 duration=250',
    ]);
  });
});
