/* eslint-disable  @typescript-eslint/no-explicit-any */
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { scaleBand, scaleLinear } from 'd3';
import { VicBarsConfigBuilder, VicBarsModule } from '../bars';
import { VicChartConfigBuilder, VicChartModule } from '../charts';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { NumberValue } from '../core/types/values';
import { EventType, HoverMoveAction } from '../events';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { VicLinesConfigBuilder } from './config/lines-builder';
import { LinesConfig } from './config/lines-config';
import { LinesHoverMoveEmitTooltipData } from './events/actions/lines-hover-move-actions';
import { LinesHost } from './events/lines-events.directive';
import { LinesInteractionOutput } from './events/lines-interaction-output';
import { LinesComponent } from './lines.component';
import { VicLinesModule } from './lines.module';
import { getDefined } from '../testing/get-defined';

describe('LinesComponent', () => {
  let component: LinesComponent<any>;
  let fixture: ComponentFixture<LinesComponent<any>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [LinesComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        XyChartScalesService,
        chartPointerListenerProvider,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(LinesComponent);
    component = fixture.componentInstance;
  });

  describe('drawMarks()', () => {
    const duration = 50;
    beforeEach(() => {
      component.scales = {} as any;
      spyOn(component, 'setLine');
      spyOn(component, 'getTransitionDuration').and.returnValue(duration);
      spyOn(component, 'drawLines');
      spyOn(component, 'drawPointMarkers');
      spyOn(component, 'drawLineLabels');
      component.config = new VicLinesConfigBuilder()
        .data([])
        .xDate((dimension) => dimension.valueAccessor(() => null as any))
        .y((dimension) => dimension.valueAccessor(() => null as any))
        .stroke((stroke) =>
          stroke.color((dimension) =>
            dimension.valueAccessor(() => null as any)
          )
        )
        .getConfig();
    });
    it('calls setLine once', () => {
      component.drawMarks();
      expect(component.setLine).toHaveBeenCalledTimes(1);
    });
    it('calls getTransitionDuration once', () => {
      component.drawMarks();
      expect(component.getTransitionDuration).toHaveBeenCalledTimes(1);
    });
    it('calls drawLines once and with the correct argument', () => {
      component.drawMarks();
      expect(component.drawLines).toHaveBeenCalledOnceWith(duration);
    });
    it('calls drawPointMarkers once with the correct argument if config.pointMarkers is truthy', () => {
      component.config = new VicLinesConfigBuilder()
        .data([])
        .xDate((dimension) => dimension.valueAccessor(() => null as any))
        .y((dimension) => dimension.valueAccessor(() => null as any))
        .stroke((stroke) =>
          stroke.color((dimension) =>
            dimension.valueAccessor(() => null as any)
          )
        )
        .pointMarkers()
        .getConfig();
      component.drawMarks();
      expect(component.drawPointMarkers).toHaveBeenCalledOnceWith(duration);
    });
    it('does not call drawPointMarkers once if config.pointMarkers is undefined', () => {
      component.drawMarks();
      expect(component.drawPointMarkers).toHaveBeenCalledTimes(0);
    });
    it('calls drawLineLabels once if config.labelLines is true', () => {
      component.config = new VicLinesConfigBuilder()
        .data([])
        .xDate((dimension) => dimension.valueAccessor(() => null as any))
        .y((dimension) => dimension.valueAccessor(() => null as any))
        .stroke((stroke) =>
          stroke.color((dimension) =>
            dimension.valueAccessor(() => null as any)
          )
        )
        .labelLines(true)
        .getConfig();
      component.drawMarks();
      expect(component.drawLineLabels).toHaveBeenCalledTimes(1);
    });
    it('does not call drawLineLabels once if config.labelLines is false', () => {
      component.drawMarks();
      expect(component.drawLineLabels).toHaveBeenCalledTimes(0);
    });
  });
});

type LineDatum = { x: NumberValue; y: NumberValue; category: string };

function getRow(x: NumberValue, y: NumberValue, category = 'a'): LineDatum {
  return { x, y, category };
}

function getLinesBuilder(data: LineDatum[]): VicLinesConfigBuilder<LineDatum> {
  return new VicLinesConfigBuilder<LineDatum>()
    .data(data)
    .xQuantitative((x) => x.valueAccessor((d) => d.x).domain([0, 10]))
    .y((y) => y.valueAccessor((d) => d.y).domain([0, 10]))
    .stroke((stroke) =>
      stroke.color((color) => color.valueAccessor((d) => d.category))
    );
}

// The chart area is 100 by 100, so a value of 1 is 10px.
const chartConfig = new VicChartConfigBuilder()
  .scalingStrategy('fixed')
  .maxWidth(100)
  .maxHeight(100)
  .margin({ top: 0, right: 0, bottom: 0, left: 0 })
  .transitionDuration(0)
  .getConfig();

@Component({
  selector: 'vic-test-rendered-lines',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (linesConfig(); as config) {
          <svg:g
            vic-primary-marks-lines
            [config]="config"
            vicLinesEvents
            [hoverMoveActions]="hoverMoveActions"
            (interactionOutput)="output = $event"
          ></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicLinesModule],
})
class RenderedLinesComponent {
  chartConfig = chartConfig;
  linesConfig = signal<LinesConfig<LineDatum> | undefined>(undefined);
  hoverMoveActions: HoverMoveAction<LinesHost<LineDatum>>[] = [
    new LinesHoverMoveEmitTooltipData(),
  ];
  output: LinesInteractionOutput<LineDatum> | null = null;
}

describe('LinesComponent in a chart', () => {
  function renderLines(
    config: LinesConfig<LineDatum>
  ): ComponentFixture<RenderedLinesComponent> {
    const fixture = TestBed.createComponent(RenderedLinesComponent);
    fixture.componentInstance.linesConfig.set(config);
    fixture.detectChanges();
    return fixture;
  }

  function getLines(
    fixture: ComponentFixture<RenderedLinesComponent>
  ): LinesComponent<LineDatum> {
    return fixture.debugElement.query(By.directive(LinesComponent))
      .componentInstance;
  }

  function getAttributes(
    fixture: ComponentFixture<RenderedLinesComponent>,
    selector: string,
    name: string
  ): (string | null)[] {
    const elements: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll(selector)
    );
    return elements.map((element) => element.getAttribute(name));
  }

  describe('drawing', () => {
    it('draws one path per category in the color of the category', () => {
      const fixture = renderLines(
        getLinesBuilder([
          getRow(0, 0, 'a'),
          getRow(0, 10, 'b'),
          getRow(10, 10, 'a'),
          getRow(10, 0, 'b'),
        ])
          .datumClass((d) => `line-${d.category}`)
          .getConfig()
      );
      expect(getAttributes(fixture, '.vic-lines-line', 'd')).toEqual([
        'M0,100L100,0',
        'M0,0L100,100',
      ]);
      expect(getAttributes(fixture, '.vic-lines-line', 'stroke')).toEqual([
        '#4e79a7',
        '#f28e2c',
      ]);
      expect(getAttributes(fixture, '.vic-lines-line', 'class')).toEqual([
        'vic-lines-line line-a',
        'vic-lines-line line-b',
      ]);
    });

    it('joins lines, areas and markers across rows with a missing x or y value', () => {
      const fixture = renderLines(
        getLinesBuilder([
          getRow(0, 5),
          getRow(2, null),
          getRow(null, 2),
          getRow(4, NaN),
          getRow(10, 5),
        ])
          .areaFills()
          .pointMarkers()
          .getConfig()
      );
      expect(getAttributes(fixture, '.vic-lines-line', 'd')).toEqual([
        'M0,50L100,50',
      ]);
      expect(getAttributes(fixture, '.vic-lines-area', 'd')).toEqual([
        'M0,50L100,50L100,100L0,100Z',
      ]);
      expect(getAttributes(fixture, '.vic-lines-marker', 'index')).toEqual([
        '0',
        '4',
      ]);
    });

    it('labels each line at its last point', () => {
      const fixture = renderLines(
        getLinesBuilder([getRow(0, 5), getRow(8, 5), getRow(10, null)])
          .labelLines(true)
          .getConfig()
      );
      expect(getAttributes(fixture, '.vic-lines-label', 'x')).toEqual(['76px']);
      expect(getAttributes(fixture, '.vic-lines-label', 'y')).toEqual(['38px']);
    });

    it('draws nothing and does not throw if there are no data', () => {
      const fixture = renderLines(getLinesBuilder([]).getConfig());
      expect(getAttributes(fixture, '.vic-lines-line', 'd')).toEqual([]);
    });
  });

  describe('the kinds published with the scales', () => {
    it('are quantitative for quantitative x and y dimensions', () => {
      const lines = getLines(
        renderLines(getLinesBuilder([getRow(0, 5), getRow(10, 5)]).getConfig())
      );
      expect(lines['chartScales'].scales()?.kinds).toEqual({
        x: 'quantitative',
        y: 'quantitative',
      });
    });

    it('are date for a date x dimension', () => {
      const lines = getLines(
        renderLines(
          getLinesBuilder([getRow(0, 5), getRow(10, 5)])
            .xDate((x) =>
              x.valueAccessor(
                (d) => new Date(Date.UTC(2000 + getDefined(d.x), 0, 1))
              )
            )
            .getConfig()
        )
      );
      expect(lines['chartScales'].scales()?.kinds).toEqual({
        x: 'date',
        y: 'quantitative',
      });
    });
  });

  describe('scales that do not fit the config', () => {
    it('skips the draw if either of the scales in the chart is a band scale', () => {
      const lines = getLines(
        renderLines(getLinesBuilder([getRow(0, 5), getRow(10, 5)]).getConfig())
      );
      const drawMarks = spyOn(lines, 'drawMarks');
      const linear = () => scaleLinear([0, 10], [0, 100]);
      const band = () => scaleBand(['p', 'q'], [0, 100]);
      const scales = lines['chartScales'];
      scales.updateScales({ x: band(), y: linear() });
      scales.updateScales({ x: linear(), y: band() });
      expect(drawMarks).not.toHaveBeenCalled();
      scales.updateScales({ x: linear(), y: linear() });
      expect(drawMarks).toHaveBeenCalledTimes(1);
    });
  });

  describe('getTooltipData()', () => {
    it('formats the x and y values with the format specifiers', () => {
      const lines = getLines(
        renderLines(
          getLinesBuilder([getRow(1, 5)])
            .xQuantitative((x) =>
              x
                .valueAccessor((d) => d.x)
                .domain([0, 10])
                .formatSpecifier('.1f')
            )
            .getConfig()
        )
      );
      const tooltipData = lines.getTooltipData(0);
      expect(tooltipData.datum).toEqual(getRow(1, 5));
      expect(tooltipData.color).toBe('#4e79a7');
      expect(tooltipData.values).toEqual({
        strokeColor: 'a',
        x: '1.0',
        y: '5',
      });
      expect(tooltipData.anchor).toEqual({ x: 10, y: 50 });
    });

    it('formats dates with the format specifier, and other values with a formatFunction', () => {
      const lines = getLines(
        renderLines(
          getLinesBuilder([getRow(1, 5)])
            .xDate((x) =>
              x
                .valueAccessor(
                  (d) => new Date(Date.UTC(2000 + getDefined(d.x), 0, 1))
                )
                .formatSpecifier('%Y')
            )
            .y((y) =>
              y.valueAccessor((d) => d.y).formatFunction((d) => `${d.y} units`)
            )
            .getConfig()
        )
      );
      expect(lines.getTooltipData(0).values).toEqual({
        strokeColor: 'a',
        x: '2001',
        y: '5 units',
      });
    });

    it('formats a missing value as an empty string', () => {
      const lines = getLines(
        renderLines(
          getLinesBuilder([getRow(1, 5), getRow(2, null)])
            .y((y) =>
              y
                .valueAccessor((d) => d.y)
                .domain([0, 10])
                .formatSpecifier('.1f')
            )
            .getConfig()
        )
      );
      expect(lines.getTooltipData(1).values.y).toBe('');
    });
  });

  describe('hovering', () => {
    function hover(
      fixture: ComponentFixture<RenderedLinesComponent>,
      x: number,
      y: number
    ): LinesInteractionOutput<LineDatum> | null {
      const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
      const { left, top } = svg.getBoundingClientRect();
      svg.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: left + x,
          clientY: top + y,
        })
      );
      return fixture.componentInstance.output;
    }

    it('emits the datum of the closest point', () => {
      const fixture = renderLines(
        getLinesBuilder([getRow(1, 5), getRow(9, 5)]).getConfig()
      );
      const output = hover(fixture, 80, 50);
      expect(output?.type).toBe(EventType.HoverMove);
      expect(output?.datum).toEqual(getRow(9, 5));
    });

    it('never emits a row with no y value, even if the scale gives a missing value a position', () => {
      const fixture = renderLines(
        getLinesBuilder([getRow(1, 5), getRow(9, null)])
          .y((y) =>
            y
              .valueAccessor((d) => d.y)
              .domain([0, 10])
              .scaleFn(() => scaleLinear().unknown(50))
          )
          .pointerDetectionRadius(200)
          .getConfig()
      );
      const output = hover(fixture, 90, 50);
      expect(output?.datum).toEqual(getRow(1, 5));
    });
  });
});

@Component({
  selector: 'vic-test-bars-and-lines',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="barsConfig"></svg:g>
        <svg:g vic-primary-marks-lines [config]="linesConfig"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicBarsModule, VicLinesModule],
})
class BarsAndLinesComponent {
  chartConfig = chartConfig;
  barsConfig = new VicBarsConfigBuilder<LineDatum, string>()
    .data([getRow(1, 5)])
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.category))
        .y((y) => y.valueAccessor((d) => d.y))
    )
    .getConfig();
  linesConfig = getLinesBuilder([getRow(0, 5), getRow(10, 5)]).getConfig();
}

describe('a lines component that shares a chart with bars', () => {
  it("draws only on the scales made from its own config, not on the bars' band scale", () => {
    const draw = spyOn(LinesComponent.prototype, 'drawMarks').and.callThrough();
    const fixture = TestBed.createComponent(BarsAndLinesComponent);
    fixture.detectChanges();
    expect(draw).toHaveBeenCalledTimes(1);
    const line: Element =
      fixture.nativeElement.querySelector('.vic-lines-line');
    expect(line.getAttribute('d')).toBe('M0,50L100,50');
  });
});
