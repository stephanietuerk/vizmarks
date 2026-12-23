/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VicChartModule } from '../charts/chart.module';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { VicStackedBarsConfigBuilder } from './config/stacked-bars-builder';
import { StackedBarsConfig } from './config/stacked-bars-config';
import { StackedBarsComponent } from './stacked-bars.component';
import { VicStackedBarsModule } from './stacked-bars.module';
import { getDefined } from '../testing/get-defined';

describe('StackedBarsComponent', () => {
  let component: StackedBarsComponent<any, string>;
  let fixture: ComponentFixture<StackedBarsComponent<any, string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackedBarsComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        XyChartScalesService,
        chartPointerListenerProvider,
      ],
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
        @if (barsConfig(); as config) {
          <svg:g vic-primary-marks-stacked-bars [config]="config"></svg:g>
        }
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
  barsConfig = signal<StackedBarsConfig<Datum, string> | undefined>(undefined);
}

describe('StackedBarsComponent category colors', () => {
  const data: Datum[] = [
    { year: '2020', fruit: 'apple', value: 1 },
    { year: '2021', fruit: 'apple', value: 2 },
    { year: '2021', fruit: 'banana', value: 3 },
  ];

  function getCategoryFills(domain: string[] | null): (string | null)[] {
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

describe('StackedBarsComponent rendered bars', () => {
  const data: Datum[] = [
    { year: '2020', fruit: 'apple', value: 1 },
    { year: '2021', fruit: 'apple', value: 2 },
    { year: '2021', fruit: 'banana', value: 3 },
  ];

  function renderBars(
    orientation: 'horizontal' | 'vertical',
    options: (
      builder: VicStackedBarsConfigBuilder<Datum, string>
    ) => void = () => undefined
  ): Element[] {
    const builder = new VicStackedBarsConfigBuilder<Datum, string>()
      .data(data)
      .color((color) =>
        color.valueAccessor((d) => d.fruit).range(['red', 'yellow'])
      );
    if (orientation === 'horizontal') {
      builder.horizontal((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.value))
          .y((y) => y.valueAccessor((d) => d.year))
      );
    } else {
      builder.vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.year))
          .y((y) => y.valueAccessor((d) => d.value))
      );
    }
    options(builder);
    const fixture = TestBed.createComponent(RenderedStackedBarsComponent);
    fixture.componentInstance.barsConfig.set(builder.getConfig());
    fixture.detectChanges();
    return Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-bars-bar')
    );
  }

  function getNumber(element: Element, attribute: string): number {
    return parseFloat(getDefined(element.getAttribute(attribute)));
  }

  (['horizontal', 'vertical'] as const).forEach((orientation) => {
    it(`gives a ${orientation} bar no size if a category has no datum at an ordinal value`, () => {
      const bars = renderBars(orientation);
      const [ordinal, size] =
        orientation === 'horizontal' ? ['y', 'width'] : ['x', 'height'];
      expect(bars.length).toBe(4);
      bars.forEach((bar) => {
        ['x', 'y', 'width', 'height'].forEach((attribute) =>
          expect(getNumber(bar, attribute)).not.toBeNaN()
        );
      });
      const [apple2020, , banana2020] = bars;
      expect(getNumber(banana2020, size)).toBe(0);
      expect(getNumber(banana2020, ordinal)).toBe(
        getNumber(apple2020, ordinal)
      );
    });
  });

  it('only passes existing data to datumClass', () => {
    const bars = renderBars('vertical', (builder) =>
      builder.datumClass((d) => d.fruit)
    );
    expect(bars.map((bar) => bar.parentElement?.getAttribute('class'))).toEqual(
      [
        'vic-stacked-bars-group apple',
        'vic-stacked-bars-group apple',
        'vic-stacked-bars-group',
        'vic-stacked-bars-group banana',
      ]
    );
  });

  it('applies custom fills to the bars they match', () => {
    const bars = renderBars('vertical', (builder) =>
      builder.customFills([
        { defId: 'dots', shouldApply: (d: Datum) => d.value === 2 },
      ])
    );
    expect(
      [bars[0], bars[1], bars[3]].map((b) => b.getAttribute('fill'))
    ).toEqual(['red', 'url(#dots)', 'yellow']);
  });
});
