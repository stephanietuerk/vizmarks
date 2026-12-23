import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { VicBarsConfigBuilder, VicBarsModule } from '../../bars';
import { VicChartConfigBuilder, VicChartModule } from '../../charts';
import { VicXOrdinalAxisConfigBuilder } from '../x-ordinal/x-ordinal-axis-builder';
import { VicXQuantitativeAxisConfigBuilder } from '../x-quantitative/x-quantitative-axis-builder';
import { VicXyAxisModule } from '../xy-axis.module';
import { VicYOrdinalAxisConfigBuilder } from '../y-ordinal/y-ordinal-axis-builder';
import { VicYQuantitativeAxisConfigBuilder } from '../y-quantitative-axis/y-quantitative-axis-builder';

type Datum = { name: string; value: number };

function barsBuilder(): VicBarsConfigBuilder<Datum, string> {
  return new VicBarsConfigBuilder<Datum, string>().data([
    { name: 'a', value: 1 },
    { name: 'b', value: 2 },
  ]);
}

@Component({
  selector: 'vic-test-axis-mix-blend-mode',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="horizontalBars"></svg:g>
        <svg:g vic-x-quantitative-axis [config]="xQuantitative"></svg:g>
        <svg:g vic-y-ordinal-axis [config]="yOrdinal"></svg:g>
      </ng-container>
    </vic-xy-chart>
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="verticalBars"></svg:g>
        <svg:g vic-x-ordinal-axis [config]="xOrdinal"></svg:g>
        <svg:g vic-y-quantitative-axis [config]="yQuantitative"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicBarsModule, VicXyAxisModule],
})
class AxisMixBlendModeComponent {
  chartConfig = new VicChartConfigBuilder().getConfig();
  horizontalBars = barsBuilder()
    .horizontal((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.value))
        .y((y) => y.valueAccessor((d) => d.name))
    )
    .getConfig();
  verticalBars = barsBuilder()
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.name))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .getConfig();
  xQuantitative = new VicXQuantitativeAxisConfigBuilder<number>()
    .mixBlendMode('multiply')
    .getConfig();
  yQuantitative = new VicYQuantitativeAxisConfigBuilder<number>()
    .mixBlendMode('multiply')
    .getConfig();
  xOrdinal = new VicXOrdinalAxisConfigBuilder<string>()
    .mixBlendMode('multiply')
    .getConfig();
  yOrdinal = new VicYOrdinalAxisConfigBuilder<string>()
    .mixBlendMode('multiply')
    .getConfig();
}

describe('axis mix blend mode', () => {
  ['x-quantitative', 'y-quantitative', 'x-ordinal', 'y-ordinal'].forEach(
    (axis) => {
      it(`applies the mix blend mode from the config to a ${axis} axis`, () => {
        const fixture = TestBed.createComponent(AxisMixBlendModeComponent);
        fixture.detectChanges();
        const element = fixture.nativeElement.querySelector(
          `[vic-${axis}-axis]`
        );
        expect(getComputedStyle(element).mixBlendMode).toBe('multiply');
      });
    }
  );
});
