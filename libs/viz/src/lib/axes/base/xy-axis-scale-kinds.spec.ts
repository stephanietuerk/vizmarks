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
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYOrdinalAxisConfigBuilder,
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
        <svg:g vic-y-ordinal-axis [config]="yAxis"></svg:g>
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
  yAxis = new VicYOrdinalAxisConfigBuilder<string>().getConfig();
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
    expect(scales.scales().kinds).toEqual({ x: 'number', y: 'ordinal' });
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
    expect(errors).toEqual([message('quantitative x'), message('ordinal y')]);
  });

  it('decides the kind from what the marks published, not from the scale', async () => {
    await detectChanges();
    scales.updateScales({ kinds: { x: 'ordinal', y: 'ordinal' } });
    await detectChanges();
    expect(errors).toEqual([
      jasmine.stringMatching(/^The quantitative x axis was given an ordinal/),
    ]);
  });
});
