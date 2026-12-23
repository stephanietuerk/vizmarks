/* eslint-disable  @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VicChartModule } from '../charts/chart.module';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { NumberValue } from '../core/types/values';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { VicGroupedBarsConfigBuilder } from './config/grouped-bars-builder';
import { GroupedBarsConfig } from './config/grouped-bars-config';
import { GroupedBarsComponent } from './grouped-bars.component';
import { VicGroupedBarsModule } from './grouped-bars.module';
import { getDefined } from '../testing/get-defined';

describe('GroupedBarsComponent', () => {
  let component: GroupedBarsComponent<any, string>;
  let fixture: ComponentFixture<GroupedBarsComponent<any, string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GroupedBarsComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        XyChartScalesService,
        chartPointerListenerProvider,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(GroupedBarsComponent<any, string>);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

type Datum = { year: string; fruit: string; value: NumberValue };

@Component({
  selector: 'vic-test-rendered-grouped-bars',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (barsConfig(); as config) {
          <svg:g vic-primary-grouped-bars [config]="config"></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicGroupedBarsModule],
})
class RenderedGroupedBarsComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .margin({ top: 10, right: 20, bottom: 30, left: 40 })
    .getConfig();
  barsConfig = signal<GroupedBarsConfig<Datum, string> | undefined>(undefined);
}

describe('GroupedBarsComponent in a vertical chart', () => {
  function getBarExtents(
    values: NumberValue[],
    includeZeroInDomain = true
  ): { top: number; bottom: number }[] {
    const fixture = TestBed.createComponent(RenderedGroupedBarsComponent);
    fixture.componentInstance.barsConfig.set(
      new VicGroupedBarsConfigBuilder<Datum, string>()
        .data(
          values.map((value, i) => ({
            year: '2020',
            fruit: `fruit-${i}`,
            value,
          }))
        )
        .vertical((bars) =>
          bars
            .x((x) => x.valueAccessor((d) => d.year))
            .y((y) =>
              y
                .valueAccessor((d) => d.value)
                .includeZeroInDomain(includeZeroInDomain)
            )
        )
        .color((color) => color.valueAccessor((d) => d.fruit))
        .getConfig()
    );
    fixture.detectChanges();
    const bars: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-grouped-bars-bar')
    );
    return bars.map((bar) => {
      const transform = getDefined(
        getDefined(bar.parentElement).getAttribute('transform')
      );
      const top = Number(
        getDefined(transform.match(/translate\(.*,(.*)\)/))[1]
      );
      return { top, bottom: top + Number(bar.getAttribute('height')) };
    });
  }

  it('draws bars from zero to their value for positive, negative, zero, and non-numeric values', () => {
    expect(getBarExtents([10, -10, 0, null, undefined])).toEqual([
      { top: 10, bottom: 190 },
      { top: 190, bottom: 370 },
      { top: 190, bottom: 190 },
      { top: 190, bottom: 190 },
      { top: 190, bottom: 190 },
    ]);
  });

  it('draws negative bars down from the top of the chart if the domain excludes zero', () => {
    expect(getBarExtents([-5, -10], false)).toEqual([
      { top: 10, bottom: 10 },
      { top: 10, bottom: 370 },
    ]);
  });
});
