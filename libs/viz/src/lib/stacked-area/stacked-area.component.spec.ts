/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VicChartModule } from '../charts/chart.module';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { VicStackedAreaConfigBuilder } from './config/stacked-area-builder';
import { StackedAreaConfig } from './config/stacked-area-config';
import { StackedAreaComponent } from './stacked-area.component';
import { VicStackedAreaModule } from './stacked-area.module';

type Datum = { date: Date; value: number; category: string };

describe('StackedAreaComponent', () => {
  let component: StackedAreaComponent<any, string>;
  let fixture: ComponentFixture<StackedAreaComponent<any, string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackedAreaComponent],
      providers: [ChartLayoutService, XyChartScalesService],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(StackedAreaComponent<any, string>);
    component = fixture.componentInstance;
    component.config = new VicStackedAreaConfigBuilder<Datum, string>()
      .data([
        { date: new Date('2020-01-01'), value: 1, category: 'a' },
        { date: new Date('2020-01-02'), value: 2, category: 'a' },
        { date: new Date('2020-01-03'), value: 3, category: 'a' },
        { date: new Date('2020-01-01'), value: 4, category: 'b' },
        { date: new Date('2020-01-02'), value: 5, category: 'b' },
        { date: new Date('2020-01-03'), value: 7, category: 'b' },
      ])
      .y((dimension) => dimension.valueAccessor((d) => d.value))
      .xDate((dimension) => dimension.valueAccessor((d) => d.date))
      .color((dimension) => dimension.valueAccessor((d) => d.category))
      .getConfig();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

@Component({
  selector: 'vic-test-rendered-stacked-area',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-stacked-area [config]="areaConfig()"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicStackedAreaModule],
})
class RenderedStackedAreaComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
  areaConfig = signal<StackedAreaConfig<Datum, string>>(undefined);
}

describe('StackedAreaComponent area colors', () => {
  const fullData: Datum[] = [
    { date: new Date('2020-01-01'), value: 1, category: 'a' },
    { date: new Date('2020-01-02'), value: 2, category: 'a' },
    { date: new Date('2020-01-01'), value: 4, category: 'b' },
    { date: new Date('2020-01-02'), value: 5, category: 'b' },
  ];
  const dataWithoutFirstB = fullData.filter((_, i) => i !== 2);

  let fixture: ComponentFixture<RenderedStackedAreaComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(RenderedStackedAreaComponent);
  });

  function draw(
    data: Datum[],
    options: { domain?: string[]; categoricalOrder?: string[] } = {}
  ): void {
    const builder = new VicStackedAreaConfigBuilder<Datum, string>()
      .data(data)
      .xDate((x) => x.valueAccessor((d) => d.date))
      .y((y) => y.valueAccessor((d) => d.value))
      .color((color) =>
        color
          .valueAccessor((d) => d.category)
          .domain(options.domain ?? null)
          .range(['red', 'blue', 'green', 'black'])
      );
    if (options.categoricalOrder) {
      builder.categoricalOrder(options.categoricalOrder);
    }
    fixture.componentInstance.areaConfig.set(builder.getConfig());
    fixture.detectChanges();
  }

  function getFills(): string[] {
    const areas: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')
    );
    return areas.map((area) => area.getAttribute('fill'));
  }

  it('uses the category color if the category has no datum at the first x value', () => {
    draw(dataWithoutFirstB);
    expect(getFills()).toEqual(['red', 'blue']);
  });

  it('uses the category color if the category has no data', () => {
    draw(fullData, { domain: ['c', 'a', 'b'] });
    expect(getFills()).toEqual(['red', 'blue', 'green']);
  });

  it('uses the category color if a categorical order is provided', () => {
    draw(dataWithoutFirstB, { categoricalOrder: ['a', 'b'] });
    expect(getFills()).toEqual(['blue', 'red']);
  });

  it('keeps the category color on update if the category loses its datum at the first x value', async () => {
    draw(fullData);
    draw(dataWithoutFirstB);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(getFills()).toEqual(['red', 'blue']);
  });
});

describe('StackedAreaComponent rendered areas', () => {
  const day = (n: number) => new Date(Date.UTC(2020, 0, n));

  function render(
    data: Datum[],
    options: (
      builder: VicStackedAreaConfigBuilder<Datum, string>
    ) => void = () => undefined
  ): ComponentFixture<RenderedStackedAreaComponent> {
    const builder = new VicStackedAreaConfigBuilder<Datum, string>()
      .data(data)
      .xDate((x) => x.valueAccessor((d) => d.date))
      .y((y) => y.valueAccessor((d) => d.value))
      .color((color) => color.valueAccessor((d) => d.category));
    options(builder);
    const fixture = TestBed.createComponent(RenderedStackedAreaComponent);
    fixture.componentInstance.areaConfig.set(builder.getConfig());
    fixture.detectChanges();
    return fixture;
  }

  function getPaths(
    fixture: ComponentFixture<RenderedStackedAreaComponent>
  ): string[] {
    const areas: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')
    );
    return areas.map((area) => area.getAttribute('d'));
  }

  it('draws a missing datum as zero', () => {
    const missing: Datum[] = [
      { date: day(1), value: 1, category: 'a' },
      { date: day(2), value: 2, category: 'a' },
      { date: day(2), value: 5, category: 'b' },
    ];
    const zero = [...missing, { date: day(1), value: 0, category: 'b' }];
    const paths = getPaths(render(missing));
    expect(paths.join()).not.toContain('NaN');
    expect(paths).toEqual(getPaths(render(zero)));
  });

  it('draws areas from left to right if the first category has no datum at the first x value', () => {
    const missing: Datum[] = [
      { date: day(2), value: 2, category: 'a' },
      { date: day(3), value: 2, category: 'a' },
      { date: day(1), value: 4, category: 'b' },
      { date: day(2), value: 5, category: 'b' },
      { date: day(3), value: 5, category: 'b' },
    ];
    const zero = [{ date: day(1), value: 0, category: 'a' }, ...missing];
    expect(getPaths(render(missing))).toEqual(getPaths(render(zero)));
  });

  it('passes the first existing datum of each area to datumClass', () => {
    const fixture = render(
      [
        { date: day(1), value: 1, category: 'a' },
        { date: day(2), value: 2, category: 'a' },
        { date: day(2), value: 5, category: 'b' },
      ],
      (builder) =>
        builder
          .color((color) =>
            color.valueAccessor((d) => d.category).domain(['a', 'b', 'c'])
          )
          .datumClass((d) => `${d.category}-${d.value}`)
    );
    const areas: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')
    );
    expect(areas.map((area) => area.getAttribute('class'))).toEqual([
      'vic-stacked-area-area a-1',
      'vic-stacked-area-area b-5',
      'vic-stacked-area-area',
    ]);
  });

  it('applies the mix blend mode from the config', () => {
    const fixture = render(
      [
        { date: day(1), value: 1, category: 'a' },
        { date: day(2), value: 2, category: 'a' },
      ],
      (builder) => builder.mixBlendMode('multiply')
    );
    const marks = fixture.nativeElement.querySelector(
      '[vic-primary-marks-stacked-area]'
    );
    expect(getComputedStyle(marks).mixBlendMode).toBe('multiply');
  });
});
