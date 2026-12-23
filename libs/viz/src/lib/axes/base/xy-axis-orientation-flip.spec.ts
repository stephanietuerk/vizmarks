/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicXOrdinalAxisConfigBuilder,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYOrdinalAxisConfigBuilder,
  VicYQuantitativeAxisConfigBuilder,
  XQuantitativeAxisComponent,
  XyAxis,
  XyChartScales,
} from 'vizmarks';
import { By } from '@angular/platform-browser';
import { config as rxjsConfig } from 'rxjs';
import { getDefined } from '../../testing/get-defined';

/**
 * Flips a bar chart between horizontal and vertical at runtime, with or without swapping its axes
 *  for the ones that match the bars' new dimensions.
 *
 * Errors thrown after render go to Angular's `ErrorHandler`. Errors thrown while drawing go to
 *  RxJS, because axes draw inside a subscription to the chart's scales. These tests collect both.
 */

type Orientation = 'horizontal' | 'vertical';

interface Datum {
  value: number;
  name: string;
}

const data: Datum[] = [
  { value: 1, name: 'a' },
  { value: 10, name: 'b' },
];

function barsConfig(orientation: Orientation) {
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

// The margins differ so that a flip also changes the chart's ranges.
function chartConfig(orientation: Orientation) {
  return new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .margin({
      top: 10,
      right: 20,
      bottom: orientation === 'horizontal' ? 30 : 80,
      left: orientation === 'horizontal' ? 80 : 40,
    })
    .transitionDuration(0)
    .getConfig();
}

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
abstract class FlipComponent {
  xOrdinal = new VicXOrdinalAxisConfigBuilder<string>().getConfig();
  yOrdinal = new VicYOrdinalAxisConfigBuilder<string>().getConfig();
  xQuantitative = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  yQuantitative = new VicYQuantitativeAxisConfigBuilder<number>().getConfig();
  /** Which axes are in the template, or null for none. */
  axes = signal<Orientation | null>('horizontal');
  chartConfig = signal(chartConfig('horizontal'));
  barsConfig = signal(barsConfig('horizontal'));

  flipMarks(orientation: Orientation): void {
    this.chartConfig.set(chartConfig(orientation));
    this.barsConfig.set(barsConfig(orientation));
  }

  flip(orientation: Orientation): void {
    this.axes.set(orientation);
    this.flipMarks(orientation);
  }
}

const bars = `<svg:g vic-primary-marks-bars [config]="barsConfig()"></svg:g>`;

const axes = `
  @if (axes() === 'horizontal') {
    <svg:g vic-x-quantitative-axis [config]="xQuantitative"></svg:g>
    <svg:g vic-y-ordinal-axis [config]="yOrdinal"></svg:g>
  } @else if (axes() === 'vertical') {
    <svg:g vic-x-ordinal-axis [config]="xOrdinal"></svg:g>
    <svg:g vic-y-quantitative-axis [config]="yQuantitative"></svg:g>
  }
`;

@Component({
  selector: 'vic-test-flip-axes-before-marks',
  template: `
    <vic-xy-chart [config]="chartConfig()">
      <ng-container svg-elements> ${axes} ${bars} </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicBarsModule, VicChartModule, VicXyAxisModule],
})
class AxesBeforeMarksComponent extends FlipComponent {}

@Component({
  selector: 'vic-test-flip-axes-after-marks',
  template: `
    <vic-xy-chart [config]="chartConfig()">
      <ng-container svg-elements> ${bars} ${axes} </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicBarsModule, VicChartModule, VicXyAxisModule],
})
class AxesAfterMarksComponent extends FlipComponent {}

describe('flipping the orientation of a bar chart that has axes', () => {
  const initialOnUnhandledError = rxjsConfig.onUnhandledError;
  let errors: string[];

  beforeEach(() => {
    errors = [];
    const handleError = (error: Error) => errors.push(error.message);
    rxjsConfig.onUnhandledError = handleError;
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
    });
  });

  afterEach(() => {
    rxjsConfig.onUnhandledError = initialOnUnhandledError;
  });

  // RxJS reports subscriber errors from a timeout.
  async function detectChanges(
    fixture: ComponentFixture<FlipComponent>
  ): Promise<void> {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }

  function axisClasses(
    fixture: ComponentFixture<FlipComponent>
  ): (string | undefined)[] {
    const host: HTMLElement = fixture.nativeElement;
    return Array.from(host.querySelectorAll('.vic-axis-group')).map((group) =>
      Array.from(getDefined(group.parentElement).attributes)
        .map((attribute) => attribute.name)
        .find((name) => name.endsWith('-axis'))
    );
  }

  async function flipBothWays(
    fixture: ComponentFixture<FlipComponent>
  ): Promise<void> {
    await detectChanges(fixture);
    expect(errors).toEqual([]);
    fixture.componentInstance.flip('vertical');
    await detectChanges(fixture);
    expect(axisClasses(fixture)).toEqual([
      'vic-x-ordinal-axis',
      'vic-y-quantitative-axis',
    ]);
    fixture.componentInstance.flip('horizontal');
    await detectChanges(fixture);
    expect(axisClasses(fixture)).toEqual([
      'vic-x-quantitative-axis',
      'vic-y-ordinal-axis',
    ]);
  }

  it('does not throw if the axes come before the marks in the template', async () => {
    await flipBothWays(TestBed.createComponent(AxesBeforeMarksComponent));
    expect(errors).toEqual([]);
  });

  it('does not throw if the axes come after the marks in the template', async () => {
    await flipBothWays(TestBed.createComponent(AxesAfterMarksComponent));
    expect(errors).toEqual([]);
  });

  it('throws once per axis if the axes do not match the marks from the first render', async () => {
    const fixture = TestBed.createComponent(AxesBeforeMarksComponent);
    fixture.componentInstance.axes.set('vertical');
    await detectChanges(fixture);
    expect(axisClasses(fixture)).toEqual([]);
    expect(errors.length).toBe(2);
  });

  describe('if the axes are not swapped', () => {
    const mismatches = [
      jasmine.stringMatching(/^The quantitative x axis was given an ordinal/),
      jasmine.stringMatching(
        /^The ordinal y axis was given a quantitative scale/
      ),
    ];
    let fixture: ComponentFixture<FlipComponent>;
    let drawAxis: jasmine.Spy;

    beforeEach(async () => {
      fixture = TestBed.createComponent(AxesAfterMarksComponent);
      await detectChanges(fixture);
      drawAxis = spyOn<any>(XyAxis.prototype, 'drawAxis').and.callThrough();
    });

    it('throws once per axis, after render, and does not draw the mismatched scales', async () => {
      fixture.componentInstance.flipMarks('vertical');
      await detectChanges(fixture);
      expect(errors).toEqual(mismatches);
      // Each axis draws the old scales at the new ranges before it receives the mismatched scale.
      expect(drawAxis).toHaveBeenCalledTimes(2);
      drawAxis.calls.reset();

      fixture.componentInstance.chartConfig.set(chartConfig('horizontal'));
      await detectChanges(fixture);
      expect(errors).toEqual(mismatches);
      expect(drawAxis).not.toHaveBeenCalled();
    });

    it('draws again once the scales match, and throws if they stop matching', async () => {
      fixture.componentInstance.flipMarks('vertical');
      await detectChanges(fixture);

      errors = [];
      drawAxis.calls.reset();
      fixture.componentInstance.flipMarks('horizontal');
      await detectChanges(fixture);
      expect(errors).toEqual([]);
      expect(drawAxis).toHaveBeenCalled();

      fixture.componentInstance.flipMarks('vertical');
      await detectChanges(fixture);
      expect(errors).toEqual(mismatches);
    });

    describe('and an axis receives a mismatched scale directly', () => {
      let axis: XQuantitativeAxisComponent;
      let matchingScales: XyChartScales;

      beforeEach(() => {
        axis = fixture.debugElement.query(
          By.directive(XQuantitativeAxisComponent)
        ).componentInstance;
        matchingScales = axis.scales;
        axis.scales = {
          ...matchingScales,
          x: matchingScales.y,
          kinds: { ...matchingScales.kinds, x: matchingScales.kinds.y },
        };
        axis.drawMarks();
        expect(errors).toEqual([]);
      });

      it('throws after the next render', async () => {
        await detectChanges(fixture);
        expect(errors).toEqual([mismatches[0]]);
      });

      it('does not throw if a matching scale arrives before the render', async () => {
        axis.scales = matchingScales;
        axis.drawMarks();
        await detectChanges(fixture);
        expect(errors).toEqual([]);
      });

      it('does not throw if the axis is destroyed before the render', async () => {
        fixture.componentInstance.axes.set(null);
        await detectChanges(fixture);
        expect(axisClasses(fixture)).toEqual([]);
        expect(errors).toEqual([]);
      });
    });
  });
});
