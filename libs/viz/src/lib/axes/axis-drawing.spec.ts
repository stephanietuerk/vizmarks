import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { select, utcYear } from 'd3';
import {
  DateTicksBuilder,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicDotsConfigBuilder,
  VicDotsModule,
  VicLinesConfigBuilder,
  VicLinesModule,
  VicXDateAxisConfigBuilder,
  VicXOrdinalAxisConfigBuilder,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYDateAxisConfigBuilder,
  VicYOrdinalAxisConfigBuilder,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';

/**
 * Draws axes in real charts, through the public builders and templates, and reads what they draw.
 *
 * The chart is 600 by 400 with the margins below, so the plot runs from x = 44 to x = 578 and from
 *  y = 11 to y = 367. Bars include zero in their quantitative domain, so values on both sides of
 *  zero give a domain of -5 to 10, with zero a third of the way along.
 */

type Orientation = 'horizontal' | 'vertical';

interface Datum {
  value: number;
  name: string;
}

const margin = { top: 11, right: 22, bottom: 33, left: 44 };
const plot = { left: 44, right: 578, top: 11, bottom: 367 };
const plotWidth = plot.right - plot.left;
const plotHeight = plot.bottom - plot.top;

const names = ['alpha one', 'beta two', 'gamma/three'];
const datasets = {
  positive: [1, 10, 4],
  mixed: [-5, 10, 4],
  negative: [-5, -10, -4],
} satisfies Record<string, number[]>;
type Dataset = keyof typeof datasets;

function data(values: number[]): Datum[] {
  return values.map((value, i) => ({ value, name: names[i] }));
}

function chartConfig(width = 600, transitionDuration = 0) {
  return new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(width)
    .maxHeight(400)
    .margin(margin)
    .transitionDuration(transitionDuration)
    .getConfig();
}

function barsConfig(orientation: Orientation, datums: Datum[]) {
  const builder = new VicBarsConfigBuilder<Datum, string>().data(datums);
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

type XQuantitativeBuilder = VicXQuantitativeAxisConfigBuilder<number>;
type YQuantitativeBuilder = VicYQuantitativeAxisConfigBuilder<number>;
type XOrdinalBuilder = VicXOrdinalAxisConfigBuilder<string>;
type YOrdinalBuilder = VicYOrdinalAxisConfigBuilder<string>;

/** Each function receives a new builder and returns it, configured. */
interface AxisOptions {
  xQuantitative?: (axis: XQuantitativeBuilder) => XQuantitativeBuilder;
  yQuantitative?: (axis: YQuantitativeBuilder) => YQuantitativeBuilder;
  xOrdinal?: (axis: XOrdinalBuilder) => XOrdinalBuilder;
  yOrdinal?: (axis: YOrdinalBuilder) => YOrdinalBuilder;
}

const keep = <T>(axis: T): T => axis;

function xQuantitativeConfig(options: AxisOptions) {
  return (options.xQuantitative ?? keep)(
    new VicXQuantitativeAxisConfigBuilder<number>()
  ).getConfig();
}
function yQuantitativeConfig(options: AxisOptions) {
  return (options.yQuantitative ?? keep)(
    new VicYQuantitativeAxisConfigBuilder<number>()
  ).getConfig();
}
function xOrdinalConfig(options: AxisOptions) {
  return (options.xOrdinal ?? keep)(
    new VicXOrdinalAxisConfigBuilder<string>()
  ).getConfig();
}
function yOrdinalConfig(options: AxisOptions) {
  return (options.yOrdinal ?? keep)(
    new VicYOrdinalAxisConfigBuilder<string>()
  ).getConfig();
}

/** Horizontal bars have a quantitative x axis and an ordinal y axis; vertical bars the reverse. */
@Component({
  selector: 'vic-test-axis-drawing-bars',
  template: `
    <vic-xy-chart [config]="chart()">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-bars [config]="bars()"></svg:g>
        @if (orientation() === 'horizontal') {
          <svg:g vic-x-quantitative-axis [config]="xQuantitative()"></svg:g>
          <svg:g vic-y-ordinal-axis [config]="yOrdinal()"></svg:g>
        } @else {
          <svg:g vic-x-ordinal-axis [config]="xOrdinal()"></svg:g>
          <svg:g vic-y-quantitative-axis [config]="yQuantitative()"></svg:g>
        }
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicBarsModule, VicXyAxisModule],
})
class BarsComponent {
  orientation = signal<Orientation>('horizontal');
  chart = signal(chartConfig());
  bars = signal(barsConfig('horizontal', data(datasets.positive)));
  xQuantitative = signal(xQuantitativeConfig({}));
  yQuantitative = signal(yQuantitativeConfig({}));
  xOrdinal = signal(xOrdinalConfig({}));
  yOrdinal = signal(yOrdinalConfig({}));

  setAxes(options: AxisOptions): void {
    this.xQuantitative.set(xQuantitativeConfig(options));
    this.yQuantitative.set(yQuantitativeConfig(options));
    this.xOrdinal.set(xOrdinalConfig(options));
    this.yOrdinal.set(yOrdinalConfig(options));
  }
}

interface DateDatum {
  date: Date;
  value: number;
}

// 1 April 1960, 1975 and 1990, in UTC.
const dates: DateDatum[] = [1960, 1975, 1990].map((year, i) => ({
  date: new Date(Date.UTC(year, 3, 1)),
  value: i,
}));

@Component({
  selector: 'vic-test-axis-drawing-dates',
  template: `
    <vic-xy-chart [config]="chart">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-lines [config]="lines"></svg:g>
        <svg:g vic-x-date-axis [config]="x()"></svg:g>
        <svg:g vic-y-quantitative-axis [config]="y"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicLinesModule, VicXyAxisModule],
})
class DatesComponent {
  chart = chartConfig(700);
  lines = new VicLinesConfigBuilder<DateDatum>()
    .data(dates)
    .xDate((x) => x.valueAccessor((d) => d.date))
    .y((y) => y.valueAccessor((d) => d.value))
    .getConfig();
  x = signal(new VicXDateAxisConfigBuilder().getConfig());
  y = new VicYQuantitativeAxisConfigBuilder<number>().getConfig();
}

/** Dates on the y axis, which dots can have and lines cannot. */
@Component({
  selector: 'vic-test-axis-drawing-y-dates',
  template: `
    <vic-xy-chart [config]="chart">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-dots [config]="dots"></svg:g>
        <svg:g vic-x-quantitative-axis [config]="x"></svg:g>
        <svg:g vic-y-date-axis [config]="y()"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicDotsModule, VicXyAxisModule],
})
class YDatesComponent {
  chart = chartConfig(700);
  dots = new VicDotsConfigBuilder<DateDatum>()
    .data(dates)
    .xQuantitative((x) => x.valueAccessor((d) => d.value))
    .yDate((y) => y.valueAccessor((d) => d.date))
    .getConfig();
  x = new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
  y = signal(new VicYDateAxisConfigBuilder().getConfig());
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs change detection and waits for transitions of zero duration and for wrapped labels, which
 *  are drawn in an animation frame. The second pass sets host bindings that depend on the draw.
 */
async function render<T>(fixture: ComponentFixture<T>): Promise<void> {
  fixture.detectChanges();
  await wait(100);
  fixture.detectChanges();
  await wait(100);
}

type AxisName =
  | 'x-quantitative'
  | 'y-quantitative'
  | 'x-ordinal'
  | 'y-ordinal'
  | 'x-date'
  | 'y-date';

function axisHost<T>(fixture: ComponentFixture<T>, axis: AxisName): Element {
  const host: HTMLElement = fixture.nativeElement;
  const element = host.querySelector(`[vic-${axis}-axis]`);
  if (element === null) throw new Error(`No ${axis} axis was drawn`);
  return element;
}

function axisGroup<T>(fixture: ComponentFixture<T>, axis: AxisName): Element {
  const element = axisHost(fixture, axis).querySelector('.vic-axis-group');
  if (element === null) throw new Error(`The ${axis} axis has no axis group`);
  return element;
}

function axisLine<T>(
  fixture: ComponentFixture<T>,
  axis: AxisName
): Element | null {
  return axisGroup(fixture, axis).querySelector(':scope > .domain');
}

function ticks<T>(fixture: ComponentFixture<T>, axis: AxisName): Element[] {
  return Array.from(
    axisGroup(fixture, axis).querySelectorAll(':scope > .tick')
  );
}

function tickLabels<T>(fixture: ComponentFixture<T>, axis: AxisName): string[] {
  return ticks(fixture, axis).map(
    (tick) => tick.querySelector('text')?.textContent ?? ''
  );
}

function gridGroup<T>(
  fixture: ComponentFixture<T>,
  axis: AxisName
): Element | null {
  return axisHost(fixture, axis).querySelector('.vic-grid-group');
}

function gridLines<T>(fixture: ComponentFixture<T>, axis: AxisName): Element[] {
  return Array.from(gridGroup(fixture, axis)?.querySelectorAll('.tick') ?? []);
}

function isHidden(element: Element): boolean {
  return (
    element instanceof SVGElement &&
    element.style.getPropertyValue('display') === 'none'
  );
}

function axisLabel<T>(fixture: ComponentFixture<T>, axis: AxisName): Element {
  const label = axisGroup(fixture, axis).querySelector('.vic-axis-label');
  if (label === null) throw new Error(`The ${axis} axis has no label`);
  return label;
}

/** Reads `translate(x, y)` as numbers, so that rounding in the last digits does not matter. */
function translation(transform: string | null): [number, number] {
  const match = /^translate\(([-\d.e]+),\s*([-\d.e]+)\)$/.exec(transform ?? '');
  if (match === null) throw new Error(`Not a translation: ${transform}`);
  return [Number(match[1]), Number(match[2])];
}

function expectTranslation(
  transform: string | null,
  [x, y]: [number, number]
): void {
  const [actualX, actualY] = translation(transform);
  expect(actualX).toBeCloseTo(x, 6);
  expect(actualY).toBeCloseTo(y, 6);
}

interface SideCase {
  orientation: Orientation;
  x: 'bottom' | 'top';
  y: 'left' | 'right';
}

const sideCases: SideCase[] = [
  { orientation: 'horizontal', x: 'bottom', y: 'left' },
  { orientation: 'horizontal', x: 'top', y: 'right' },
  { orientation: 'vertical', x: 'bottom', y: 'left' },
  { orientation: 'vertical', x: 'top', y: 'right' },
];

function axesFor(orientation: Orientation): {
  x: AxisName;
  y: AxisName;
  quantitative: AxisName;
  ordinal: AxisName;
} {
  return orientation === 'horizontal'
    ? {
        x: 'x-quantitative',
        y: 'y-ordinal',
        quantitative: 'x-quantitative',
        ordinal: 'y-ordinal',
      }
    : {
        x: 'x-ordinal',
        y: 'y-quantitative',
        quantitative: 'y-quantitative',
        ordinal: 'x-ordinal',
      };
}

/** Where each side puts its axis. */
const sideTranslation = {
  bottom: [0, plot.bottom],
  top: [0, plot.top],
  left: [plot.left, 0],
  right: [plot.right, 0],
} satisfies Record<string, [number, number]>;

/** Where the zero line goes, from the axis's own position, for a domain of -5 to 10. */
const zeroX = plot.left + plotWidth / 3;
const zeroY = plot.bottom - plotHeight / 3;
const zeroLineTranslation = {
  bottom: [0, zeroY - plot.bottom],
  top: [0, zeroY - plot.top],
  left: [zeroX - plot.left, 0],
  right: [zeroX - plot.right, 0],
} satisfies Record<string, [number, number]>;

describe('drawing axes', () => {
  let fixture: ComponentFixture<BarsComponent>;

  async function drawBars(
    orientation: Orientation,
    dataset: Dataset,
    options: AxisOptions = {}
  ): Promise<void> {
    fixture = TestBed.createComponent(BarsComponent);
    fixture.componentInstance.orientation.set(orientation);
    fixture.componentInstance.bars.set(
      barsConfig(orientation, data(datasets[dataset]))
    );
    fixture.componentInstance.setAxes(options);
    await render(fixture);
  }

  function sides(side: SideCase): AxisOptions {
    return {
      xQuantitative: (axis) => axis.side(side.x),
      xOrdinal: (axis) => axis.side(side.x),
      yQuantitative: (axis) => axis.side(side.y),
      yOrdinal: (axis) => axis.side(side.y),
    };
  }

  describe('position', () => {
    sideCases.forEach((side) => {
      it(`puts the axes of ${side.orientation} bars on the ${side.x} and the ${side.y}`, async () => {
        await drawBars(side.orientation, 'positive', sides(side));
        const axes = axesFor(side.orientation);
        expectTranslation(
          axisHost(fixture, axes.x).getAttribute('transform'),
          sideTranslation[side.x]
        );
        expectTranslation(
          axisHost(fixture, axes.y).getAttribute('transform'),
          sideTranslation[side.y]
        );
      });
    });
  });

  describe('axis line', () => {
    sideCases.forEach((side) => {
      const axes = axesFor(side.orientation);
      const ordinalSide = side.orientation === 'horizontal' ? side.y : side.x;
      const quantitativeSide =
        side.orientation === 'horizontal' ? side.x : side.y;

      describe(`of ${side.orientation} bars, with axes on the ${side.x} and the ${side.y}`, () => {
        it(`moves the ${ordinalSide} ordinal axis line to zero if the values are on both sides of zero`, async () => {
          await drawBars(side.orientation, 'mixed', sides(side));
          const line = axisLine(fixture, axes.ordinal);
          expect(line?.getAttribute('class')).toBe(
            'domain baseline zero-axis-baseline'
          );
          expect(line?.getAttribute('stroke-dasharray')).toBe('2, 2');
          expectTranslation(
            line?.getAttribute('transform') ?? null,
            zeroLineTranslation[ordinalSide]
          );
        });

        it(`keeps the ${ordinalSide} zero line if the baseline is not displayed`, async () => {
          await drawBars(side.orientation, 'mixed', {
            xOrdinal: (axis) =>
              axis.side(side.x).baseline((line) => line.display(false)),
            yOrdinal: (axis) =>
              axis.side(side.y).baseline((line) => line.display(false)),
          });
          const line = axisLine(fixture, axes.ordinal);
          expect(line?.getAttribute('class')).toBe(
            'domain baseline zero-axis-baseline'
          );
          expectTranslation(
            line?.getAttribute('transform') ?? null,
            zeroLineTranslation[ordinalSide]
          );
        });

        it(`uses the zero line's dasharray on the ${ordinalSide}`, async () => {
          await drawBars(side.orientation, 'mixed', {
            xOrdinal: (axis) =>
              axis
                .side(side.x)
                .baseline((line) => line.zeroBaseline({ dasharray: '4, 1' })),
            yOrdinal: (axis) =>
              axis
                .side(side.y)
                .baseline((line) => line.zeroBaseline({ dasharray: '4, 1' })),
          });
          expect(
            axisLine(fixture, axes.ordinal)?.getAttribute('stroke-dasharray')
          ).toBe('4, 1');
        });

        (['positive', 'negative'] as const).forEach((dataset) => {
          it(`draws no ${ordinalSide} ordinal axis line by default if the values are ${dataset}`, async () => {
            await drawBars(side.orientation, dataset, sides(side));
            expect(axisLine(fixture, axes.ordinal)).toBeNull();
          });

          it(`draws the ${ordinalSide} ordinal axis line at the edge if it is displayed and the values are ${dataset}`, async () => {
            await drawBars(side.orientation, dataset, {
              xOrdinal: (axis) =>
                axis.side(side.x).baseline((line) => line.display(true)),
              yOrdinal: (axis) =>
                axis.side(side.y).baseline((line) => line.display(true)),
            });
            const line = axisLine(fixture, axes.ordinal);
            expect(line?.getAttribute('class')).toBe('domain baseline');
            expect(line?.hasAttribute('transform')).toBeFalse();
            expect(line?.hasAttribute('stroke-dasharray')).toBeFalse();
          });
        });

        (['positive', 'mixed', 'negative'] as const).forEach((dataset) => {
          it(`draws the ${quantitativeSide} quantitative axis line at the edge if the values are ${dataset}`, async () => {
            await drawBars(side.orientation, dataset, sides(side));
            const line = axisLine(fixture, axes.quantitative);
            expect(line?.getAttribute('class')).toBe('domain baseline');
            expect(line?.hasAttribute('transform')).toBeFalse();
            expect(line?.hasAttribute('stroke-dasharray')).toBeFalse();
          });

          it(`draws no ${quantitativeSide} quantitative axis line if it is not displayed and the values are ${dataset}`, async () => {
            await drawBars(side.orientation, dataset, {
              xQuantitative: (axis) =>
                axis.side(side.x).baseline((line) => line.display(false)),
              yQuantitative: (axis) =>
                axis.side(side.y).baseline((line) => line.display(false)),
            });
            expect(axisLine(fixture, axes.quantitative)).toBeNull();
          });
        });
      });
    });

    it('puts the line of a date axis at zero on the other axis', async () => {
      const dateFixture = TestBed.createComponent(DatesComponent);
      // The values run from 0 to 2: move them so that they cross zero.
      dateFixture.componentInstance.lines =
        new VicLinesConfigBuilder<DateDatum>()
          .data(dates.map((d) => ({ ...d, value: d.value - 1 })))
          .xDate((x) => x.valueAccessor((d) => d.date))
          .y((y) => y.valueAccessor((d) => d.value))
          .getConfig();
      dateFixture.componentInstance.x.set(
        new VicXDateAxisConfigBuilder()
          .ticks((ticks) => ticks.format('%Y'))
          .getConfig()
      );
      await render(dateFixture);
      const line = axisLine(dateFixture, 'x-date');
      expect(line?.getAttribute('class')).toBe(
        'domain baseline zero-axis-baseline'
      );
      expectTranslation(line?.getAttribute('transform') ?? null, [
        0,
        -plotHeight / 2,
      ]);
    });
  });

  describe('ticks', () => {
    function tickLines(axis: AxisName): Element[] {
      return ticks(fixture, axis).map((tick) => {
        const line = tick.querySelector('line');
        if (line === null) throw new Error('A tick has no line');
        return line;
      });
    }

    it('sets the size of the tick lines and the ends of the axis line', async () => {
      await drawBars('horizontal', 'positive', {
        xQuantitative: (axis) => axis.ticks((t) => t.size(9)),
        yOrdinal: (axis) => axis.ticks((t) => t.size(9)),
      });
      tickLines('x-quantitative').forEach((line) =>
        expect(line.getAttribute('y2')).toBe('9')
      );
      tickLines('y-ordinal').forEach((line) =>
        expect(line.getAttribute('x2')).toBe('-9')
      );
      expect(axisLine(fixture, 'x-quantitative')?.getAttribute('d')).toBe(
        `M${plot.left + 0.5},9V0.5H${plot.right + 0.5}V9`
      );
    });

    it('sets the inner and outer sizes separately', async () => {
      await drawBars('vertical', 'positive', {
        yQuantitative: (axis) => axis.ticks((t) => t.sizeInner(3).sizeOuter(5)),
        xOrdinal: (axis) => axis.ticks((t) => t.sizeInner(3).sizeOuter(5)),
      });
      tickLines('y-quantitative').forEach((line) =>
        expect(line.getAttribute('x2')).toBe('-3')
      );
      tickLines('x-ordinal').forEach((line) =>
        expect(line.getAttribute('y2')).toBe('3')
      );
      expect(axisLine(fixture, 'y-quantitative')?.getAttribute('d')).toBe(
        `M-5,${plot.bottom + 0.5}H0.5V${plot.top + 0.5}H-5`
      );
    });

    it('removes the tick lines and labels if they are not displayed', async () => {
      await drawBars('horizontal', 'positive', {
        xQuantitative: (axis) =>
          axis.ticks((t) => t.marksDisplay(false).labelsDisplay(false)),
        yOrdinal: (axis) => axis.ticks((t) => t.marksDisplay(false)),
      });
      const xTicks = ticks(fixture, 'x-quantitative');
      expect(xTicks.length).toBeGreaterThan(0);
      xTicks.forEach((tick) => {
        expect(tick.querySelector('line')).toBeNull();
        expect(tick.querySelector('text')).toBeNull();
      });
      ticks(fixture, 'y-ordinal').forEach((tick) =>
        expect(tick.querySelector('line')).toBeNull()
      );
      expect(tickLabels(fixture, 'y-ordinal')).toEqual([
        'gamma/three',
        'beta two',
        'alpha one',
      ]);
    });

    it('rotates the tick labels counterclockwise if the rotation is positive', async () => {
      await drawBars('vertical', 'positive', {
        xOrdinal: (axis) => axis.ticks((t) => t.rotate(30)),
      });
      const labels = ticks(fixture, 'x-ordinal').map((tick) =>
        tick.querySelector('text')
      );
      expect(labels.length).toBe(3);
      labels.forEach((label) => {
        expect(label?.style.transform).toBe('rotate(-30deg)');
        expect(label?.getAttribute('text-anchor')).toBe('end');
      });
    });

    it('rotates the tick labels clockwise if the rotation is negative', async () => {
      await drawBars('vertical', 'positive', {
        xOrdinal: (axis) => axis.ticks((t) => t.rotate(-30)),
      });
      const labels = ticks(fixture, 'x-ordinal').map((tick) =>
        tick.querySelector('text')
      );
      expect(labels.length).toBe(3);
      labels.forEach((label) => {
        expect(label?.style.transform).toBe('rotate(30deg)');
      });
    });

    it('adds the class that the function returns to each tick', async () => {
      await drawBars('horizontal', 'positive', {
        yOrdinal: (axis) =>
          axis.ticks((t) => t.class((d) => (d === 'beta two' ? 'chosen' : ''))),
      });
      expect(
        ticks(fixture, 'y-ordinal').map((tick) => tick.getAttribute('class'))
      ).toEqual(['tick', 'tick chosen', 'tick']);
    });

    it('wraps tick labels at the width that a function returns from the plot width and the number of ticks', async () => {
      const width = jasmine.createSpy('width').and.returnValue(1);
      await drawBars('vertical', 'positive', {
        xOrdinal: (axis) => axis.ticks((t) => t.wrap((w) => w.width(width))),
      });
      expect(width).toHaveBeenCalledWith(plotWidth, 3);
      // At a width of 1, every word is on its own line. Empty lines are left out: a word wider
      // than the width is followed by one.
      expect(
        ticks(fixture, 'x-ordinal').map((tick) =>
          Array.from(tick.querySelectorAll('text tspan'))
            .map((line) => line.textContent)
            .filter((line) => line !== '')
        )
      ).toEqual([['alpha', 'one'], ['beta', 'two'], ['gamma/three']]);
    });
  });

  describe('label', () => {
    const text = 'Annual revenue growth';

    it('centers the label of a top axis in the top margin', async () => {
      await drawBars('horizontal', 'positive', {
        xQuantitative: (axis) =>
          axis.side('top').label((label) => label.text(text)),
      });
      const label = axisLabel(fixture, 'x-quantitative');
      expect(label.textContent).toBe(text);
      expect(label.getAttribute('x')).toBe(`${plot.left + plotWidth / 2}`);
      expect(label.getAttribute('y')).toBe(`${-margin.top + 4}`);
      expect(label.getAttribute('text-anchor')).toBe('middle');
    });

    it('places the label of a bottom axis at the start, with an offset', async () => {
      await drawBars('horizontal', 'positive', {
        xQuantitative: (axis) =>
          axis.label((label) =>
            label.text(text).position('start').offset({ x: 3, y: 5 })
          ),
      });
      const label = axisLabel(fixture, 'x-quantitative');
      expect(label.getAttribute('x')).toBe(`${plot.left + 3}`);
      expect(label.getAttribute('y')).toBe(`${margin.bottom - 4 + 5}`);
      expect(label.getAttribute('text-anchor')).toBe('start');
    });

    it('places the label of a bottom axis at the end', async () => {
      await drawBars('vertical', 'positive', {
        xOrdinal: (axis) =>
          axis.label((label) => label.text(text).position('end')),
      });
      const label = axisLabel(fixture, 'x-ordinal');
      expect(label.getAttribute('x')).toBe(`${plot.right}`);
      expect(label.getAttribute('y')).toBe(`${margin.bottom - 4}`);
      expect(label.getAttribute('text-anchor')).toBe('end');
    });

    it('rotates the label of a right axis and centers it in the right margin', async () => {
      await drawBars('vertical', 'positive', {
        yQuantitative: (axis) =>
          axis.side('right').label((label) => label.text(text)),
      });
      const label = axisLabel(fixture, 'y-quantitative');
      expect(label.textContent).toBe(text);
      expect(label.getAttribute('transform')).toBe('rotate(-90)');
      expect(label.getAttribute('x')).toBe(`${-(plot.top + plotHeight / 2)}`);
      expect(label.getAttribute('y')).toBe(`${margin.right - 1}`);
      expect(label.getAttribute('text-anchor')).toBe('middle');
      expect(label.getAttribute('alignment-baseline')).toBe('baseline');
    });

    it('places the label of a left axis at the start, above the axis', async () => {
      await drawBars('horizontal', 'positive', {
        yOrdinal: (axis) =>
          axis.label((label) =>
            label.text(text).position('start').offset({ x: 3, y: 5 })
          ),
      });
      const label = axisLabel(fixture, 'y-ordinal');
      expect(label.hasAttribute('transform')).toBeFalse();
      expect(label.getAttribute('x')).toBe('3');
      expect(label.getAttribute('y')).toBe(`${plot.top + 5}`);
      expect(label.getAttribute('text-anchor')).toBe('end');
    });

    it('places the label of a right axis at the end, with its anchor', async () => {
      await drawBars('horizontal', 'positive', {
        yOrdinal: (axis) =>
          axis
            .side('right')
            .label((label) => label.text(text).position('end').anchor('start')),
      });
      const label = axisLabel(fixture, 'y-ordinal');
      expect(label.getAttribute('x')).toBe('0');
      expect(label.getAttribute('y')).toBe(`${plot.bottom}`);
      expect(label.getAttribute('text-anchor')).toBe('start');
    });

    it('wraps the rotated label of a left axis into lines placed from the offset', async () => {
      await drawBars('horizontal', 'positive', {
        yOrdinal: (axis) =>
          axis.label((label) =>
            label
              .text(text)
              .offset({ x: 3, y: 5 })
              .wrap((wrap) => wrap.width(40))
          ),
      });
      const label = axisLabel(fixture, 'y-ordinal');
      expect(label.getAttribute('transform')).toBe('rotate(-90)');
      const lines = Array.from(label.querySelectorAll('tspan'));
      expect(lines.map((line) => line.textContent)).toEqual([
        'Annual',
        'revenue',
        'growth',
      ]);
      lines.forEach((line) => {
        expect(line.getAttribute('x')).toBe(
          `${-(5 + plotHeight / 2 + margin.top)}`
        );
        expect(line.getAttribute('y')).toBe(`${-(margin.left - 3) + 1}`);
        expect(line.getAttribute('text-anchor')).toBe('middle');
        expect(line.getAttribute('alignment-baseline')).toBe('hanging');
      });
      expect(lines.map((line) => line.getAttribute('dy'))).toEqual([
        '0em',
        '1.1em',
        '2.2em',
      ]);
    });
  });

  describe('grid', () => {
    it('draws a line across the plot at each tick of a quantitative axis, except the first', async () => {
      await drawBars('horizontal', 'positive', {
        xQuantitative: (axis) => axis.grid(),
      });
      const lines = gridLines(fixture, 'x-quantitative');
      expect(lines.length).toBe(ticks(fixture, 'x-quantitative').length);
      expect(lines.map(isHidden)).toEqual(lines.map((_, i) => i === 0));
      lines.forEach((line) => {
        expect(line.getAttribute('class')).toBe('tick vic-grid-line');
        expect(line.querySelector('line')?.getAttribute('y2')).toBe(
          `${-plotHeight}`
        );
        expect(line.querySelector('text')).toBeNull();
      });
      expect(gridGroup(fixture, 'x-quantitative')?.querySelector('.domain'))
        .withContext('grid axis line')
        .toBeNull();
    });

    it('draws a line at every tick of an ordinal axis', async () => {
      await drawBars('horizontal', 'positive', {
        yOrdinal: (axis) => axis.grid(),
      });
      const lines = gridLines(fixture, 'y-ordinal');
      expect(lines.length).toBe(3);
      lines.forEach((line) => {
        expect(isHidden(line)).toBeFalse();
        expect(line.querySelector('line')?.getAttribute('x2')).toBe(
          `${plotWidth}`
        );
      });
    });

    it('shows only the lines that the filter accepts, with the stroke from the config', async () => {
      await drawBars('vertical', 'positive', {
        yQuantitative: (axis) =>
          axis.grid((grid) =>
            grid
              .filter((i) => i % 2 === 0)
              .stroke((stroke) => stroke.color('red').width(3))
          ),
      });
      const lines = gridLines(fixture, 'y-quantitative');
      expect(lines.length).toBeGreaterThan(2);
      expect(lines.map(isHidden)).toEqual(lines.map((_, i) => i % 2 === 1));
      lines.forEach((line) => {
        const stroke = line.querySelector('line');
        expect(stroke?.getAttribute('stroke')).toBe('rgb(255, 0, 0)');
        expect(stroke?.getAttribute('stroke-width')).toBe('3');
      });
    });

    it('is added and removed by a new config', async () => {
      await drawBars('horizontal', 'positive');
      expect(gridGroup(fixture, 'x-quantitative')).toBeNull();

      fixture.componentInstance.setAxes({
        xQuantitative: (axis) => axis.grid(),
      });
      await render(fixture);
      expect(gridLines(fixture, 'x-quantitative').length).toBe(
        ticks(fixture, 'x-quantitative').length
      );

      fixture.componentInstance.setAxes({});
      await render(fixture);
      expect(gridGroup(fixture, 'x-quantitative')).toBeNull();
    });
  });

  describe('date axis', () => {
    let dateFixture: ComponentFixture<DatesComponent>;

    async function drawDates(
      ticks: (ticks: DateTicksBuilder) => void
    ): Promise<string[]> {
      dateFixture = TestBed.createComponent(DatesComponent);
      dateFixture.componentInstance.x.set(
        new VicXDateAxisConfigBuilder().ticks(ticks).getConfig()
      );
      await render(dateFixture);
      return tickLabels(dateFixture, 'x-date');
    }

    (['bottom', 'top'] as const).forEach((side) => {
      it(`draws an x date axis on the ${side}`, async () => {
        dateFixture = TestBed.createComponent(DatesComponent);
        dateFixture.componentInstance.x.set(
          new VicXDateAxisConfigBuilder().side(side).getConfig()
        );
        await render(dateFixture);
        const host = axisHost(dateFixture, 'x-date');
        expect(host.getAttribute('class')).toBe('vic-axis vic-axis-x-date');
        expectTranslation(
          host.getAttribute('transform'),
          sideTranslation[side]
        );
        expect(tickLabels(dateFixture, 'x-date').length).toBeGreaterThan(1);
      });
    });

    (['left', 'right'] as const).forEach((side) => {
      it(`draws a y date axis on the ${side}`, async () => {
        const yFixture = TestBed.createComponent(YDatesComponent);
        yFixture.componentInstance.y.set(
          new VicYDateAxisConfigBuilder()
            .side(side)
            .ticks((ticks) => ticks.count(utcYear.every(10)))
            .getConfig()
        );
        await render(yFixture);
        const host = axisHost(yFixture, 'y-date');
        expect(host.getAttribute('class')).toBe('vic-axis vic-axis-y-date');
        // The chart is 700 px wide, so the right side is 100 px further right than in a bars chart.
        const x = { left: plot.left, right: plot.right + 100 }[side];
        expectTranslation(host.getAttribute('transform'), [x, 0]);
        expect(tickLabels(yFixture, 'y-date')).toEqual([
          '1970',
          '1980',
          '1990',
        ]);
      });
    });

    it('labels the ticks in the format that D3 chooses from the interval between them, if no format is set', async () => {
      // The plot is 634 px wide, so the default spacing of 40 px asks D3 for 15 ticks: every two years.
      const labels = await drawDates((ticks) => ticks);
      expect(labels).toEqual([
        '1962',
        '1964',
        '1966',
        '1968',
        '1970',
        '1972',
        '1974',
        '1976',
        '1978',
        '1980',
        '1982',
        '1984',
        '1986',
        '1988',
        '1990',
      ]);
    });

    it('labels the ticks in the format that D3 chooses for a numeric count, if no format is set', async () => {
      const labels = await drawDates((ticks) => ticks.count(5));
      expect(labels).toEqual(['1965', '1970', '1975', '1980', '1985', '1990']);
    });

    it('formats the ticks with a function of each date', async () => {
      const labels = await drawDates((ticks) =>
        ticks
          .format((date) => `'${String(date.getUTCFullYear()).slice(2)}`)
          .count(utcYear.every(10))
      );
      expect(labels).toEqual(["'70", "'80", "'90"]);
    });

    it('formats the ticks', async () => {
      const labels = await drawDates((ticks) => ticks.format('%Y'));
      expect(labels.length).toBeGreaterThan(1);
      labels.forEach((label) => expect(label).toMatch(/^19[6-9]\d$/));
      const years = labels.map(Number);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });

    it('formats the ticks with a count', async () => {
      const labels = await drawDates((ticks) => ticks.format('%b %Y').count(5));
      expect(labels).toEqual([
        'Jan 1965',
        'Jan 1970',
        'Jan 1975',
        'Jan 1980',
        'Jan 1985',
        'Jan 1990',
      ]);
    });

    it('takes a time interval as the count', async () => {
      const labels = await drawDates((ticks) =>
        ticks.format('%Y').count(utcYear.every(10))
      );
      expect(labels).toEqual(['1970', '1980', '1990']);
    });

    it('draws only the specified values that are in the domain', async () => {
      const labels = await drawDates((ticks) =>
        ticks
          .format('%Y')
          .values([
            new Date(Date.UTC(1950, 0, 1)),
            new Date(Date.UTC(1965, 0, 1)),
            new Date(Date.UTC(1983, 0, 1)),
            new Date(Date.UTC(2000, 0, 1)),
          ])
      );
      expect(labels).toEqual(['1965', '1983']);
    });
  });

  describe('timing of the grid', () => {
    // Long enough that a sample taken early cannot fall after the transition by chance.
    const transitionDuration = 1500;
    const early = 300;

    function maxGridTick(): number {
      const host: HTMLElement = fixture.nativeElement;
      const values = select(host)
        .selectAll<SVGGElement, number>(
          '[vic-x-quantitative-axis] .vic-grid-group .tick'
        )
        .data();
      return Math.max(...values);
    }

    beforeEach(async () => {
      fixture = TestBed.createComponent(BarsComponent);
      fixture.componentInstance.chart.set(chartConfig(600, transitionDuration));
      fixture.componentInstance.bars.set(
        barsConfig('horizontal', data([1, 10]))
      );
      fixture.componentInstance.setAxes({
        xQuantitative: (axis) => axis.grid(),
      });
      await render(fixture);
      expect(maxGridTick()).toBe(10);
    });

    it('keeps the old ticks until the axis transition ends if only the data changes', async () => {
      fixture.componentInstance.bars.set(
        barsConfig('horizontal', data([1, 100]))
      );
      fixture.detectChanges();
      await wait(early);
      expect(maxGridTick()).toBe(10);
      await wait(transitionDuration);
      expect(maxGridTick()).toBe(100);
    });

    it('has the new ticks from the start if the size and the data change together', async () => {
      fixture.componentInstance.chart.set(chartConfig(500, transitionDuration));
      fixture.componentInstance.bars.set(
        barsConfig('horizontal', data([1, 1000]))
      );
      fixture.detectChanges();
      await wait(early);
      expect(maxGridTick()).toBe(1000);
    });
  });
});

/**
 * Charts whose drawn size can differ from their configured size. The chart sits in a container of
 *  the given width, and is 600 by 400 at most unless the test sets another config.
 */
@Component({
  selector: 'vic-test-axis-drawing-sized',
  template: `
    <div [style.width.px]="containerWidth()">
      <vic-xy-chart [config]="chart()">
        <ng-container svg-elements>
          @if (marks() === 'dates') {
            <svg:g vic-primary-marks-lines [config]="lines"></svg:g>
            <svg:g vic-x-date-axis [config]="xDate()"></svg:g>
          } @else {
            <svg:g vic-primary-marks-bars [config]="bars()"></svg:g>
            @if (marks() === 'horizontal') {
              <svg:g vic-x-quantitative-axis [config]="xQuantitative()"></svg:g>
            } @else {
              <svg:g vic-y-quantitative-axis [config]="yQuantitative()"></svg:g>
            }
          }
        </ng-container>
      </vic-xy-chart>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicBarsModule, VicLinesModule, VicXyAxisModule],
})
class SizedChartComponent {
  containerWidth = signal(600);
  marks = signal<Orientation | 'dates'>('horizontal');
  chart = signal(
    new VicChartConfigBuilder()
      .scalingStrategy('responsive-width')
      .maxWidth(600)
      .maxHeight(400)
      .margin(margin)
      .transitionDuration(0)
      .getConfig()
  );
  bars = signal(barsConfig('horizontal', data([20, 100, 60])));
  lines = new VicLinesConfigBuilder<DateDatum>()
    .data(dates)
    .xDate((x) => x.valueAccessor((d) => d.date))
    .y((y) => y.valueAccessor((d) => d.value))
    .getConfig();
  xQuantitative = signal(xQuantitativeConfig({}));
  yQuantitative = signal(yQuantitativeConfig({}));
  xDate = signal(new VicXDateAxisConfigBuilder().getConfig());
}

describe('the default tick count', () => {
  let fixture: ComponentFixture<SizedChartComponent>;

  async function draw(
    marks: Orientation | 'dates',
    containerWidth: number,
    setUp: (chart: SizedChartComponent) => void = () => undefined
  ): Promise<void> {
    fixture = TestBed.createComponent(SizedChartComponent);
    const chart = fixture.componentInstance;
    chart.marks.set(marks);
    chart.containerWidth.set(containerWidth);
    if (marks === 'vertical') {
      chart.bars.set(barsConfig('vertical', data([20, 100, 60])));
    }
    setUp(chart);
    await render(fixture);
  }

  function labelsOf(axis: AxisName): string[] {
    return tickLabels(fixture, axis);
  }

  // Each test also states the count asked of D3: the plot length divided by the spacing of 40 px.

  it('follows the drawn width of an x axis, not the configured width', async () => {
    // 600 px wide: a plot of 534 px asks for 13 ticks.
    await draw('horizontal', 600);
    expect(labelsOf('x-quantitative').length).toBe(11);
    // 320 px wide: a plot of 254 px asks for 6 ticks.
    await draw('horizontal', 320);
    expect(labelsOf('x-quantitative')).toEqual([
      '0.0',
      '20.0',
      '40.0',
      '60.0',
      '80.0',
      '100.0',
    ]);
  });

  it('changes when the container of a drawn chart narrows', async () => {
    await draw('horizontal', 600);
    expect(labelsOf('x-quantitative').length).toBe(11);
    fixture.componentInstance.containerWidth.set(320);
    await render(fixture);
    expect(labelsOf('x-quantitative').length).toBe(6);
  });

  it('follows the drawn height of a y axis, not the configured height', async () => {
    // 600 by 400: a plot of 356 px asks for 8 ticks.
    await draw('vertical', 600);
    expect(labelsOf('y-quantitative').length).toBe(11);
    // 320 by 213: a plot of 169 px asks for 4 ticks.
    await draw('vertical', 320);
    expect(labelsOf('y-quantitative')).toEqual([
      '0.0',
      '20.0',
      '40.0',
      '60.0',
      '80.0',
      '100.0',
    ]);
  });

  it('follows the drawn width of a date axis, not the configured width', async () => {
    // 600 px wide: a plot of 534 px asks for 13 ticks, every two years from 1962.
    await draw('dates', 600);
    expect(labelsOf('x-date').length).toBe(15);
    // 320 px wide: a plot of 254 px asks for 6 ticks, every five years from 1965.
    await draw('dates', 320);
    expect(labelsOf('x-date')).toEqual([
      '1965',
      '1970',
      '1975',
      '1980',
      '1985',
      '1990',
    ]);
  });

  describe('with viewbox scaling and no configured size', () => {
    // The viewBox is 800 by 400, whatever the container's width.
    const viewboxChart = new VicChartConfigBuilder()
      .scalingStrategy('viewbox')
      .margin(margin)
      .transitionDuration(0)
      .getConfig();

    it('follows the length of an x axis in the viewBox', async () => {
      // A plot of 734 px asks for 18 ticks.
      await draw('horizontal', 320, (chart) => chart.chart.set(viewboxChart));
      expect(labelsOf('x-quantitative').length).toBe(21);
    });

    it('follows the length of a y axis in the viewBox', async () => {
      // A plot of 356 px asks for 8 ticks.
      await draw('vertical', 320, (chart) => chart.chart.set(viewboxChart));
      expect(labelsOf('y-quantitative').length).toBe(11);
    });

    it('follows the length of a date axis in the viewBox', async () => {
      await draw('dates', 320, (chart) => chart.chart.set(viewboxChart));
      expect(labelsOf('x-date').length).toBe(15);
    });
  });

  describe('is not used if the count is set', () => {
    [600, 320].forEach((containerWidth) => {
      it(`on an x axis ${containerWidth} px wide`, async () => {
        await draw('horizontal', containerWidth, (chart) =>
          chart.xQuantitative.set(
            xQuantitativeConfig({
              xQuantitative: (axis) => axis.ticks((ticks) => ticks.count(2)),
            })
          )
        );
        expect(labelsOf('x-quantitative')).toEqual(['0.0', '50.0', '100.0']);
      });

      it(`on a y axis in a chart ${containerWidth} px wide`, async () => {
        await draw('vertical', containerWidth, (chart) =>
          chart.yQuantitative.set(
            yQuantitativeConfig({
              yQuantitative: (axis) => axis.ticks((ticks) => ticks.count(2)),
            })
          )
        );
        expect(labelsOf('y-quantitative')).toEqual(['0.0', '50.0', '100.0']);
      });

      it(`on a date axis ${containerWidth} px wide`, async () => {
        await draw('dates', containerWidth, (chart) =>
          chart.xDate.set(
            new VicXDateAxisConfigBuilder()
              .ticks((ticks) => ticks.count(utcYear.every(10)))
              .getConfig()
          )
        );
        expect(labelsOf('x-date')).toEqual(['1970', '1980', '1990']);
      });
    });
  });
});
