/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { config as rxjsConfig } from 'rxjs';
import {
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicLinesConfigBuilder,
  VicLinesModule,
  VicXDateAxisConfigBuilder,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYCategoricalAxisConfigBuilder,
  XyAxis,
  XyChartComponent,
  XyChartScalesService,
} from 'vizmarks';

interface Datum {
  value: number;
  name: string;
}

@Component({
  selector: 'vic-test-axes-scale-kinds',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="barsConfig"></svg:g>
        <svg:g vic-x-quantitative-axis [config]="xAxis"></svg:g>
        <svg:g vic-y-categorical-axis [config]="yAxis"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicBarsModule, VicChartModule, VicXyAxisModule],
})
class AxesComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
  barsConfig = new VicBarsConfigBuilder<Datum, string>()
    .data([
      { value: 1, name: 'a' },
      { value: 10, name: 'b' },
    ])
    .horizontal((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.value))
        .y((y) => y.valueAccessor((d) => d.name))
    )
    .getConfig();
  xAxis = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  yAxis = new VicYCategoricalAxisConfigBuilder<string>().getConfig();
}

interface LineDatum {
  date: Date;
  year: number;
  value: number;
}

const lineData: LineDatum[] = [1960, 1990].map((year, value) => ({
  date: new Date(Date.UTC(year, 0, 1)),
  year,
  value,
}));

/** Lines of dates or of quantitative values on x, with a date or a quantitative x axis. */
@Component({
  selector: 'vic-test-axes-date-scale-kinds',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-lines [config]="linesConfig"></svg:g>
        @if (dateAxis) {
          <svg:g vic-x-date-axis [config]="dateAxisConfig"></svg:g>
        } @else {
          <svg:g
            vic-x-quantitative-axis
            [config]="quantitativeAxisConfig"
          ></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicLinesModule, VicChartModule, VicXyAxisModule],
})
class LinesAxesComponent {
  dateAxis = false;
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
  linesConfig = linesOfDates();
  dateAxisConfig = new VicXDateAxisConfigBuilder().getConfig();
  quantitativeAxisConfig = new VicXQuantitativeAxisConfigBuilder().getConfig();
}

function linesOfDates() {
  return new VicLinesConfigBuilder<LineDatum>()
    .data(lineData)
    .xDate((x) => x.valueAccessor((d) => d.date))
    .y((y) => y.valueAccessor((d) => d.value))
    .getConfig();
}

function linesOfQuantities() {
  return new VicLinesConfigBuilder<LineDatum>()
    .data(lineData)
    .xQuantitative((x) => x.valueAccessor((d) => d.year))
    .y((y) => y.valueAccessor((d) => d.value))
    .getConfig();
}

describe('axes given scales whose kinds the marks published', () => {
  const initialOnUnhandledError = rxjsConfig.onUnhandledError;
  let errors: string[];
  let fixture: ComponentFixture<AxesComponent>;
  let scales: XyChartScalesService;

  beforeEach(() => {
    errors = [];
    const handleError = (error: Error) => errors.push(error.message);
    rxjsConfig.onUnhandledError = handleError;
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
    });
    fixture = TestBed.createComponent(AxesComponent);
    fixture.detectChanges();
    scales = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(XyChartScalesService);
  });

  afterEach(() => {
    rxjsConfig.onUnhandledError = initialOnUnhandledError;
  });

  // RxJS reports subscriber errors from a timeout.
  async function detectChanges(): Promise<void> {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('publishes the kinds of the bars dimensions with the scales', async () => {
    await detectChanges();
    expect(scales.scales().kinds).toEqual({
      x: 'quantitative',
      y: 'categorical',
    });
    expect(errors).toEqual([]);
  });

  it('throws once per axis after render, and does not draw, if the scales have no kinds', async () => {
    await detectChanges();
    const drawAxis = spyOn(XyAxis.prototype as any, 'drawAxis');
    scales.updateScales({ kinds: undefined });
    await detectChanges();
    expect(drawAxis).not.toHaveBeenCalled();
    const message = (axis: string) =>
      `The ${axis} axis was given scales without their kinds. Primary marks must publish \`kinds\` with their scales: the \`kind\` of the dimension that each scale is made from.`;
    expect(errors).toEqual([
      message('quantitative x'),
      message('categorical y'),
    ]);
  });

  it('decides the kind from what the marks published, not from the scale', async () => {
    await detectChanges();
    scales.updateScales({ kinds: { x: 'categorical', y: 'categorical' } });
    await detectChanges();
    expect(errors).toEqual([
      jasmine.stringMatching(
        /^The quantitative x axis was given a categorical/
      ),
    ]);
  });
});

describe('quantitative and date axes given the other kind of scale', () => {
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
  async function draw(
    dateAxis: boolean,
    linesConfig: LinesAxesComponent['linesConfig']
  ): Promise<void> {
    const fixture = TestBed.createComponent(LinesAxesComponent);
    fixture.componentInstance.dateAxis = dateAxis;
    fixture.componentInstance.linesConfig = linesConfig;
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('a quantitative axis does not draw a date scale, and throws after render', async () => {
    const drawAxis = spyOn(XyAxis.prototype as any, 'drawAxis');
    await draw(false, linesOfDates());
    expect(drawAxis).not.toHaveBeenCalled();
    expect(errors).toEqual([
      "The quantitative x axis was given a date scale. The axis must match the marks' x dimension: use a date x axis, or give the marks a quantitative x dimension.",
    ]);
  });

  it('a date axis does not draw a quantitative scale, and throws after render', async () => {
    const drawAxis = spyOn(XyAxis.prototype as any, 'drawAxis');
    await draw(true, linesOfQuantities());
    expect(drawAxis).not.toHaveBeenCalled();
    expect(errors).toEqual([
      "The date x axis was given a quantitative scale. The axis must match the marks' x dimension: use a quantitative x axis, or give the marks a date x dimension.",
    ]);
  });

  it('each axis draws the scale of its own kind', async () => {
    const drawAxis = spyOn(XyAxis.prototype as any, 'drawAxis');
    await draw(true, linesOfDates());
    await draw(false, linesOfQuantities());
    expect(drawAxis).toHaveBeenCalledTimes(2);
    expect(errors).toEqual([]);
  });
});
