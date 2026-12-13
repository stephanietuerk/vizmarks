/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VicChartModule } from '../charts/chart.module';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { VicStackedBarsConfigBuilder } from './config/stacked-bars-builder';
import { StackedBarsConfig } from './config/stacked-bars-config';
import { StackedBarsComponent } from './stacked-bars.component';
import { VicStackedBarsModule } from './stacked-bars.module';

describe('StackedBarsComponent', () => {
  let component: StackedBarsComponent<any, string>;
  let fixture: ComponentFixture<StackedBarsComponent<any, string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackedBarsComponent],
      providers: [ChartLayoutService, XyChartScalesService],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(StackedBarsComponent<any, string>);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

type Datum = { year: string; fruit: string; value: number };

@Component({
  selector: 'vic-test-rendered-stacked-bars',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-stacked-bars [config]="barsConfig()"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicStackedBarsModule],
})
class RenderedStackedBarsComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .getConfig();
  barsConfig = signal<StackedBarsConfig<Datum, string>>(undefined);
}

describe('StackedBarsComponent category colors', () => {
  const data: Datum[] = [
    { year: '2020', fruit: 'apple', value: 1 },
    { year: '2021', fruit: 'apple', value: 2 },
    { year: '2021', fruit: 'banana', value: 3 },
  ];

  function getCategoryFills(domain: string[] | null): string[] {
    const fixture = TestBed.createComponent(RenderedStackedBarsComponent);
    fixture.componentInstance.barsConfig.set(
      new VicStackedBarsConfigBuilder<Datum, string>()
        .data(data)
        .vertical((bars) =>
          bars
            .x((x) => x.valueAccessor((d) => d.year))
            .y((y) => y.valueAccessor((d) => d.value))
        )
        .color((color) =>
          color
            .valueAccessor((d) => d.fruit)
            .domain(domain)
            .range(['red', 'yellow', 'purple', 'black'])
        )
        .getConfig()
    );
    fixture.detectChanges();
    const groups: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-bars-category-group')
    );
    return groups.map((group) => group.getAttribute('fill'));
  }

  it('uses the category color if the category has no datum at the first ordinal value', () => {
    expect(getCategoryFills(null)).toEqual(['red', 'yellow']);
  });

  it('uses the category color if the category has no data', () => {
    expect(getCategoryFills(['cherry', 'banana', 'apple'])).toEqual([
      'red',
      'yellow',
      'purple',
    ]);
  });
});
