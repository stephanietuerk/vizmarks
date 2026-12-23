/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { scaleBand } from 'd3';
import { VicChartModule } from '../charts/chart.module';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { DataValue, DateValue, NumberValue } from '../core/types/values';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { VicStackedAreaConfigBuilder } from './config/stacked-area-builder';
import { StackedAreaConfig } from './config/stacked-area-config';
import { StackedAreaSliceRecord } from './stacked-area-slice-record';
import { StackedAreaComponent } from './stacked-area.component';
import { VicStackedAreaModule } from './stacked-area.module';
import {
  dispatchAt,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { getDefined } from '../testing/get-defined';

type Datum = { date: DateValue; value: NumberValue; category: string };

describe('StackedAreaComponent', () => {
  let component: StackedAreaComponent<any, string>;
  let fixture: ComponentFixture<StackedAreaComponent<any, string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackedAreaComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        XyChartScalesService,
        chartPointerListenerProvider,
      ],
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

  it('publishes the kinds of its x and y dimensions with the scales', () => {
    component.ranges = { x: [0, 100], y: [100, 0] } as any;
    component.setChartScalesFromRanges(false);
    expect(TestBed.inject(XyChartScalesService).scales()?.kinds).toEqual({
      x: 'date',
      y: 'quantitative',
    });
  });
});

@Component({
  selector: 'vic-test-rendered-stacked-area',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (areaConfig(); as config) {
          <svg:g vic-primary-marks-stacked-area [config]="config"></svg:g>
        }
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
  areaConfig = signal<StackedAreaConfig<Datum, string> | undefined>(undefined);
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

  function getFills(): (string | null)[] {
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
  ): (string | null)[] {
    const areas: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')
    );
    return areas.map((area) => area.getAttribute('d'));
  }

  it('draws a slice with no height for a missing datum', () => {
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

  it('draws the same areas with and without a datum that has no x value', () => {
    const rows: Datum[] = [
      { date: day(1), value: 1, category: 'a' },
      { date: day(2), value: 2, category: 'a' },
      { date: day(1), value: 5, category: 'b' },
      { date: day(2), value: 4, category: 'b' },
    ];
    const paths = getPaths(
      render([...rows, { date: null, value: 50, category: 'b' }])
    );
    expect(paths.join()).not.toContain('NaN');
    expect(paths).toEqual(getPaths(render(rows)));
  });

  it('draws nothing if the chart has scales that do not fit the config, and does not throw', () => {
    const fixture = render([
      { date: day(1), value: 1, category: 'a' },
      { date: day(2), value: 2, category: 'a' },
    ]);
    const stackedArea: StackedAreaComponent<Datum, string> =
      fixture.debugElement.query(
        By.directive(StackedAreaComponent)
      ).componentInstance;
    const before = getPaths(fixture);
    expect(stackedArea['scalesFitConfig']()).toBeTrue();
    fixture.debugElement
      .query(By.directive(StackedAreaComponent))
      .injector.get(XyChartScalesService)
      .updateScales({ x: scaleBand<DataValue>().domain(['a', 'b']) });
    expect(stackedArea['scalesFitConfig']()).toBeFalse();
    expect(getPaths(fixture)).toEqual(before);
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

@Component({
  selector: 'vic-test-hovered-stacked-area',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (areaConfig(); as config) {
          <svg:g vic-primary-marks-stacked-area [config]="config"></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicStackedAreaModule],
})
class HoveredStackedAreaComponent {
  margin = { top: 10, right: 20, bottom: 30, left: 40 };
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .margin(this.margin)
    .transitionDuration(0)
    .getConfig();
  areaConfig = signal<StackedAreaConfig<Datum, string> | undefined>(undefined);
}

describe('StackedAreaComponent hovered slice', () => {
  const day = (n: number) => new Date(Date.UTC(2020, 0, n));
  const data: Datum[] = [
    { date: day(1), value: 1, category: 'a' },
    { date: day(1), value: 2, category: 'b' },
    { date: day(1), value: 3, category: 'c' },
    { date: day(2), value: 3, category: 'c' },
    { date: day(2), value: 1, category: 'a' },
    { date: day(2), value: 2, category: 'b' },
  ];

  let fixture: ComponentFixture<HoveredStackedAreaComponent>;

  function render(
    options: (
      builder: VicStackedAreaConfigBuilder<Datum, string>
    ) => void = () => undefined,
    rows: Datum[] = data
  ): void {
    const builder = new VicStackedAreaConfigBuilder<Datum, string>()
      .data(rows)
      .xDate((x) => x.valueAccessor((d) => d.date))
      .y((y) => y.valueAccessor((d) => d.value))
      .color((color) => color.valueAccessor((d) => d.category));
    options(builder);
    fixture = TestBed.createComponent(HoveredStackedAreaComponent);
    fixture.componentInstance.areaConfig.set(builder.getConfig());
    fixture.detectChanges();
  }

  /**
   * The mark record with the pointer in the middle of a category's area, next to a date. The
   *  pointer is 1 px closer to the center of the chart than the date, because the first and last
   *  dates are on the edge of the area between the axes, where nothing is found.
   */
  function hover(
    category: string,
    date: Date
  ): StackedAreaSliceRecord<Datum, string> {
    const { config, scales }: StackedAreaComponent<Datum, string> =
      fixture.debugElement.query(
        By.directive(StackedAreaComponent)
      ).componentInstance;
    const areaIndex = config.seriesCategories.indexOf(category);
    const point = getDefined(
      config.series[areaIndex].find(
        (d) => new Date(d.data[0]).getTime() === date.getTime()
      )
    );
    const areas: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')
    );
    const x = getDefined(scales.x(date));
    dispatchAt('pointermove', areas[areaIndex], {
      x: x < 300 ? x + 1 : x - 1,
      y: getDefined(scales.y((point[0] + point[1]) / 2)),
    });
    return getDefined(
      getInteractionService(fixture).hoveredMark()
    ) as StackedAreaSliceRecord<Datum, string>;
  }

  function expectEachCategoryToBeFound(date: Date, categories: string[]): void {
    categories.forEach((category) => {
      const { datum, values } = hover(category, date);
      expect(values.color).toBe(category);
      expect(datum.category).toBe(category);
      expect(datum.date).toEqual(date);
    });
  }

  it('finds the hovered slice if a categorical order is provided', () => {
    render((builder) => builder.categoricalOrder(['b', 'a', 'c']));
    expectEachCategoryToBeFound(day(1), ['a', 'b', 'c']);
  });

  it('finds the hovered slice if the rows are not in the order of the color domain', () => {
    render();
    expectEachCategoryToBeFound(day(2), ['a', 'b', 'c']);
  });

  it('finds the hovered slice if another category has no datum at the x value', () => {
    render(
      () => undefined,
      data.filter((d) => !(d.category === 'a' && d.date === data[4].date))
    );
    expectEachCategoryToBeFound(day(2), ['b', 'c']);
  });

  it('finds the hovered slice if the x value accessor creates a new date', () => {
    render((builder) =>
      builder.xDate((x) => x.valueAccessor((d) => new Date(getDefined(d.date))))
    );
    expectEachCategoryToBeFound(day(1), ['a', 'b', 'c']);
  });

  it('finds the hovered slice if another datum has no x value', () => {
    render(() => undefined, [{ date: null, value: 5, category: 'a' }, ...data]);
    expectEachCategoryToBeFound(day(1), ['a', 'b', 'c']);
  });

  it('gives an empty string for a datum with no y value', () => {
    render(
      () => undefined,
      [...data, { date: day(1), value: null, category: 'd' }]
    );
    const d = hover('a', day(1)).group.find((d) => d.values.color === 'd');
    expect(d?.formatted.y).toBe('');
  });
});
