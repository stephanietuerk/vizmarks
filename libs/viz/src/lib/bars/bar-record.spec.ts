import {
  ChangeDetectionStrategy,
  Component,
  Type,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { VicChartModule } from '../charts/chart.module';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { NumberValue } from '../core/types/values';
import { VicGroupedBarsConfigBuilder } from '../grouped-bars/config/grouped-bars-builder';
import { GroupedBarsConfig } from '../grouped-bars/config/grouped-bars-config';
import { GroupedBarsComponent } from '../grouped-bars/grouped-bars.component';
import { VicGroupedBarsModule } from '../grouped-bars/grouped-bars.module';
import { ExternalAction } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { VicStackedBarsConfigBuilder } from '../stacked-bars/config/stacked-bars-builder';
import { StackedBarsConfig } from '../stacked-bars/config/stacked-bars-config';
import { StackedBarsComponent } from '../stacked-bars/stacked-bars.component';
import { VicStackedBarsModule } from '../stacked-bars/stacked-bars.module';
import { getDefined } from '../testing/get-defined';
import {
  describeInteractiveMarks,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { BarsShowLabels } from './actions/bars-show-labels';
import { BarRecord } from './bar-record';
import { BarsComponent } from './bars.component';
import { VicBarsModule } from './bars.module';
import {
  BarsWithLabelsConfigBuilder,
  VicBarsConfigBuilder,
} from './config/bars-builder';
import { BarsConfig } from './config/bars-config';

interface Row {
  fruit: string;
  state: string;
  value: NumberValue;
}

type Ordinal = string | number | Date;
type RowRecord = BarRecord<Row, Ordinal>;
type Action = MarkAction<RowRecord, BarsComponent<Row, Ordinal>>;
type Kind = 'bars' | 'grouped' | 'stacked';

/** Plain bars have a bar for only the first row of a state, so for rows 0 and 2. */
const rows: Row[] = [
  { state: 'AL', fruit: 'apple', value: 10 },
  { state: 'AL', fruit: 'banana', value: 20 },
  { state: 'AK', fruit: 'apple', value: 5 },
  { state: 'AK', fruit: 'banana', value: 15 },
];

@Component({
  selector: 'vic-test-listened-bars',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (bars(); as config) {
          <svg:g
            vic-primary-marks-bars
            [config]="config"
            [actions]="actions()"
            (hoveredMarkChange)="hoveredMarks.push($event)"
            (pinnedMarkChange)="pinnedMarks.push($event)"
          />
        }
        @if (grouped(); as config) {
          <svg:g
            vic-primary-grouped-bars
            [config]="config"
            [actions]="actions()"
            (hoveredMarkChange)="hoveredMarks.push($event)"
            (pinnedMarkChange)="pinnedMarks.push($event)"
          />
        }
        @if (stacked(); as config) {
          <svg:g
            vic-primary-marks-stacked-bars
            [config]="config"
            [actions]="actions()"
            (hoveredMarkChange)="hoveredMarks.push($event)"
            (pinnedMarkChange)="pinnedMarks.push($event)"
          />
        }
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VicBarsModule,
    VicChartModule,
    VicGroupedBarsModule,
    VicStackedBarsModule,
  ],
})
class ListenedBarsComponent {
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .margin({ top: 10, right: 20, bottom: 30, left: 40 })
    .transitionDuration(0)
    .build();
  readonly actions = signal<Action[]>([]);
  readonly external = signal<string | null | undefined>(null);
  readonly externalActions = signal<
    ExternalAction<string, BarsComponent<Row, Ordinal>>[]
  >([]);
  readonly bars = signal<BarsConfig<Row, Ordinal> | null>(null);
  readonly grouped = signal<GroupedBarsConfig<Row, Ordinal> | null>(null);
  readonly stacked = signal<StackedBarsConfig<Row, Ordinal> | null>(null);
  readonly hoveredMarks: (RowRecord | null)[] = [];
  readonly pinnedMarks: (RowRecord | null)[] = [];
}

/** Two marks that share a config, with no output that is listened to. */
@Component({
  selector: 'vic-test-unlistened-bars',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (bars(); as config) {
          <svg:g vic-primary-marks-bars [config]="config" />
          <svg:g
            vic-primary-marks-bars
            [config]="config"
            [actions]="actions()"
            [external]="external()"
            [externalActions]="externalActions()"
          />
        }
        @if (grouped(); as config) {
          <svg:g vic-primary-grouped-bars [config]="config" />
          <svg:g
            vic-primary-grouped-bars
            [config]="config"
            [actions]="actions()"
            [external]="external()"
            [externalActions]="externalActions()"
          />
        }
        @if (stacked(); as config) {
          <svg:g vic-primary-marks-stacked-bars [config]="config" />
          <svg:g
            vic-primary-marks-stacked-bars
            [config]="config"
            [actions]="actions()"
            [external]="external()"
            [externalActions]="externalActions()"
          />
        }
      </ng-container>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VicBarsModule,
    VicChartModule,
    VicGroupedBarsModule,
    VicStackedBarsModule,
  ],
})
class UnlistenedBarsComponent extends ListenedBarsComponent {}

const componentTypes: Record<Kind, Type<BarsComponent<Row, Ordinal>>> = {
  bars: BarsComponent,
  grouped: GroupedBarsComponent,
  stacked: StackedBarsComponent,
};

interface ConfigOptions {
  data?: Row[];
  orientation?: 'horizontal' | 'vertical';
  ordinal?: (d: Row, i: number) => Ordinal;
}

type Builder =
  | VicBarsConfigBuilder<Row, Ordinal>
  | VicGroupedBarsConfigBuilder<Row, Ordinal>
  | VicStackedBarsConfigBuilder<Row, Ordinal>;

/**
 * Sets what the three builders have in common. The bar of row `i` is in a group of class `row-i`.
 */
function setShared(
  builder: Builder,
  {
    data = rows,
    orientation = 'vertical',
    ordinal = (d) => d.state,
  }: ConfigOptions
): void {
  builder
    .data(data)
    .datumClass((d) => `row-${data.indexOf(d)}`)
    .color((color) =>
      color
        .valueAccessor((d) => d.fruit)
        .formatFunction((d) => d.fruit.toUpperCase())
        .domain(['apple', 'banana'])
        .range(['red', 'yellow'])
    );
  // The builder's type leaves out the index, which is passed to the accessor.
  const accessor = ordinal as (d: Row) => Ordinal;
  if (orientation === 'vertical') {
    builder.vertical((bars) =>
      bars
        .x((x) => x.valueAccessor(accessor))
        .y((y) => y.valueAccessor((d) => d.value).formatSpecifier('.1f'))
    );
  } else {
    builder.horizontal((bars) =>
      bars
        .y((y) => y.valueAccessor(accessor))
        .x((x) => x.valueAccessor((d) => d.value).formatSpecifier('.1f'))
    );
  }
}

function setConfig(
  host: ListenedBarsComponent,
  kind: Kind,
  options: ConfigOptions = {}
): void {
  switch (kind) {
    case 'bars': {
      const builder = new VicBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, options);
      host.bars.set(builder.build());
      break;
    }
    case 'grouped': {
      const builder = new VicGroupedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, options);
      host.grouped.set(builder.build());
      break;
    }
    case 'stacked': {
      const builder = new VicStackedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, options);
      host.stacked.set(builder.build());
    }
  }
}

/**
 * Adds the marks to a chart that is already drawn, so that they are in its SVG before their
 *  first draw. A marks component that draws twice before then throws.
 */
function render(
  kind: Kind,
  options: ConfigOptions = {},
  type: Type<ListenedBarsComponent> = ListenedBarsComponent
): ComponentFixture<ListenedBarsComponent> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  setConfig(fixture.componentInstance, kind, options);
  fixture.detectChanges();
  return fixture;
}

function getMarksComponents(
  fixture: ComponentFixture<unknown>,
  kind: Kind
): BarsComponent<Row, Ordinal>[] {
  return fixture.debugElement
    .queryAll(By.directive(componentTypes[kind]))
    .map((element) => element.componentInstance);
}

function getBar(
  fixture: ComponentFixture<unknown>,
  row: number,
  part = 'bar'
): SVGRectElement {
  return getDefined<SVGRectElement>(
    fixture.nativeElement.querySelector(`.row-${row} [class$="-${part}"]`)
  );
}

/** Moves the pointer to an element, and lets what follows the pointer run. */
function moveTo(fixture: ComponentFixture<unknown>, element: Element): void {
  element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
  fixture.detectChanges();
}

function getSvg(fixture: ComponentFixture<unknown>): SVGSVGElement {
  return fixture.nativeElement.querySelector('svg.vic-chart-svg');
}

/** Returns the rectangle of a drawn element in the units of a chart that is not scaled. */
function getDrawnRect(fixture: ComponentFixture<unknown>, element: Element) {
  const svg = getSvg(fixture).getBoundingClientRect();
  const { height, width, x, y } = element.getBoundingClientRect();
  return { height, width, x: x - svg.x, y: y - svg.y };
}

const cases: { kind: Kind; group: number[] }[] = [
  { kind: 'bars', group: [2] },
  { kind: 'grouped', group: [2, 3] },
  { kind: 'stacked', group: [2, 3] },
];

cases.forEach(({ kind, group }) => {
  describe(`mark records of ${kind}`, () => {
    describe('what is reported', () => {
      it('describes the row of the bar', () => {
        const fixture = render(kind);
        const bar = getBar(fixture, 2);
        const [marks] = getMarksComponents(fixture, kind);
        moveTo(fixture, bar);
        const hoveredMark = getDefined(
          getInteractionService(fixture).hoveredMark()
        );
        expect(hoveredMark.datum).toBe(rows[2]);
        expect(hoveredMark.index).toBe(2);
        expect(hoveredMark.values).toEqual({ x: 'AK', y: 5, color: 'apple' });
        expect(hoveredMark.formatted).toEqual({
          x: 'AK',
          y: '5.0',
          color: 'APPLE',
        });
        expect(hoveredMark.color).toBe('red');
        expect(hoveredMark.element).toBe(bar);
        expect(hoveredMark.config).toBe(marks.config);
      });

      it('has every bar at the same ordinal value in its group, in drawn order', () => {
        const fixture = render(kind);
        const [marks] = getMarksComponents(fixture, kind);
        const markRecord = getDefined(marks.markRecordFor(2));
        expect(markRecord.group.map((record) => record.index)).toEqual(group);
        expect(markRecord.group.map((record) => record.datum)).toEqual(
          group.map((i) => rows[i])
        );
        expect(markRecord.group[0]).toBe(markRecord);
        markRecord.group.forEach((record) => {
          expect(record.group).toBe(markRecord.group);
          expect(record).toEqual(getDefined(marks.markRecordFor(record.index)));
        });
      });

      (['vertical', 'horizontal'] as const).forEach((orientation) => {
        it(`has the rectangle and the center of ${orientation} bars`, () => {
          const fixture = render(kind, { orientation });
          const [marks] = getMarksComponents(fixture, kind);
          [0, ...group].forEach((i) => {
            const { anchor, bounds } = getDefined(marks.markRecordFor(i));
            const drawn = getDrawnRect(fixture, getBar(fixture, i));
            expect(drawn.width).toBeGreaterThan(0);
            expect(drawn.height).toBeGreaterThan(0);
            (['height', 'width', 'x', 'y'] as const).forEach((key) =>
              expect(bounds[key]).withContext(key).toBeCloseTo(drawn[key], 1)
            );
            expect(anchor.x).toBeCloseTo(drawn.x + drawn.width / 2, 1);
            expect(anchor.y).toBeCloseTo(drawn.y + drawn.height / 2, 1);
          });
        });
      });

      it('has the dimensions of horizontal bars under their own names', () => {
        const fixture = render(kind, { orientation: 'horizontal' });
        const [marks] = getMarksComponents(fixture, kind);
        const { formatted, values } = getDefined(marks.markRecordFor(2));
        expect(values).toEqual({ x: 5, y: 'AK', color: 'apple' });
        expect(formatted).toEqual({ x: '5.0', y: 'AK', color: 'APPLE' });
      });

      it('has a missing value as it is, formatted as an empty string', () => {
        const data = [{ ...rows[0], value: null }, rows[2]];
        const fixture = render(kind, { data });
        const [marks] = getMarksComponents(fixture, kind);
        const { formatted, values } = getDefined(marks.markRecordFor(0));
        expect(values.y).toBeNull();
        expect(formatted.y).toBe('');
      });

      it('is null for a row that has no bar', () => {
        const data = [...rows, { ...rows[0], fruit: 'cherry' }];
        const fixture = render(kind, { data });
        const [marks] = getMarksComponents(fixture, kind);
        [-1, 4, 5].forEach((i) => expect(marks.markRecordFor(i)).toBeNull());
      });

      it('is null at anything but a bar of the marks', () => {
        const fixture = render(kind, {}, UnlistenedBarsComponent);
        const [first, second] = getMarksComponents(fixture, kind);
        const point = { x: 0, y: 0 };
        const bar = getBar(fixture, 0);
        expect(first.markRecordAt(point, bar)?.index).toBe(0);
        expect(second.markRecordAt(point, bar)).toBeNull();
        expect(first.markRecordAt(point, null)).toBeNull();
        expect(first.markRecordAt(point, getSvg(fixture))).toBeNull();
        expect(first.markRecordAt(point, first.elRef.nativeElement)).toBeNull();
      });

      it('is null while the bars are not those of the config', () => {
        const fixture = render(kind);
        const [marks] = getMarksComponents(fixture, kind);
        const bar = getBar(fixture, 0);
        marks.config = { ...marks.config };
        expect(marks.markRecordFor(0)).toBeNull();
        expect(marks.markRecordAt({ x: 0, y: 0 }, bar)).toBeNull();
        marks.drawMarks();
        expect(marks.markRecordFor(0)).not.toBeNull();
      });

      it('finds the row after an action has selected the bars from their groups', () => {
        const fixture = render(kind);
        const [marks] = getMarksComponents(fixture, kind);
        if (marks instanceof StackedBarsComponent) {
          marks.stackedBarGroups.select('rect');
        } else {
          marks.barGroups.select('rect');
        }
        moveTo(fixture, getBar(fixture, 2));
        expect(getInteractionService(fixture).hoveredMark()?.index).toBe(2);
      });
    });

    describe('finding the row', () => {
      // B-066
      it('tells apart rows that have the same ordinal and quantitative values', () => {
        const data = [rows[0], { ...rows[1], value: rows[0].value }, rows[2]];
        const fixture = render(kind, { data });
        const service = getInteractionService(fixture);
        moveTo(fixture, getBar(fixture, 0));
        expect(service.hoveredMark()?.datum).toBe(data[0]);
        if (kind === 'bars') {
          // The second row has no bar, so it must not be reported for the first.
          expect(
            getMarksComponents(fixture, kind)[0].markRecordFor(1)
          ).toBeNull();
          return;
        }
        moveTo(fixture, getBar(fixture, 1));
        expect(service.hoveredMark()?.datum).toBe(data[1]);
        expect(service.hoveredMark()?.formatted).toEqual({
          x: 'AL',
          y: '10.0',
          color: 'BANANA',
        });
      });

      // B-103
      it('works with an ordinal accessor that makes a new Date for each call', () => {
        const years: Record<string, number> = { AL: 2020, AK: 2021 };
        const fixture = render(kind, {
          data: kind === 'bars' ? [rows[0], rows[2]] : rows,
          ordinal: (d) => new Date(Date.UTC(years[d.state], 0, 1)),
        });
        const last = kind === 'bars' ? 1 : 3;
        moveTo(fixture, getBar(fixture, last));
        const hoveredMark = getDefined(
          getInteractionService(fixture).hoveredMark()
        );
        expect(hoveredMark.index).toBe(last);
        expect(hoveredMark.values).toEqual(
          jasmine.objectContaining({ x: new Date(Date.UTC(2021, 0, 1)) })
        );
        expect(hoveredMark.group.map(({ index }) => index)).toEqual(
          kind === 'bars' ? [1] : [2, 3]
        );
      });

      // B-124
      it('works with an ordinal accessor that uses the index of the row', () => {
        const fixture = render(kind, { ordinal: (_, i) => i });
        moveTo(fixture, getBar(fixture, 3));
        const hoveredMark = getDefined(
          getInteractionService(fixture).hoveredMark()
        );
        expect(hoveredMark.datum).toBe(rows[3]);
        expect(hoveredMark.values).toEqual({ x: 3, y: 15, color: 'banana' });
        expect(hoveredMark.formatted).toEqual({
          x: '3',
          y: '15.0',
          color: 'BANANA',
        });
      });
    });

    describeInteractiveMarks<ListenedBarsComponent>({
      marksType: componentTypes[kind],
      getElement: (marksElement, index) =>
        marksElement.querySelector(`.row-${index} [class$="-bar"]`),
      redraw: (fixture, isElsewhere) => {
        setConfig(
          fixture.componentInstance,
          kind,
          isElsewhere ? { orientation: 'horizontal' } : {}
        );
        fixture.detectChanges();
      },
      removeMarks: (fixture) => {
        fixture.componentInstance[kind].set(null);
        fixture.detectChanges();
      },
      renderListened: () => render(kind),
      renderTwo: () => render(kind, {}, UnlistenedBarsComponent),
      setActions: (fixture, actions) =>
        fixture.componentInstance.actions.set(actions),
      setExternal: (fixture, external, externalActions) => {
        fixture.componentInstance.external.set(external);
        fixture.componentInstance.externalActions.set(externalActions);
      },
    });
  });
});

describe('mark records of a stack with a missing row', () => {
  const data = rows.slice(0, 3);

  // B-125
  it('are not provided for the segment that stands in for it', () => {
    const fixture = render('stacked', { data });
    const [marks] = getMarksComponents(fixture, 'stacked');
    const segments: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-bars-bar')
    );
    const standIns = segments.filter(
      (segment) => !getDefined(segment.parentElement).matches('[class*="row-"]')
    );
    expect(segments.length).toBe(4);
    expect(standIns.length).toBe(1);
    moveTo(fixture, standIns[0]);
    expect(getInteractionService(fixture).hoveredMark()).toBeNull();
    expect(marks.markRecordFor(2)?.group.map((record) => record.index)).toEqual(
      [2]
    );
  });
});

(['bars', 'grouped'] as const).forEach((kind) => {
  function renderWith(
    set: (builder: BarsWithLabelsConfigBuilder<Row, Ordinal>) => void
  ): ComponentFixture<ListenedBarsComponent> {
    const fixture = TestBed.createComponent(ListenedBarsComponent);
    if (kind === 'bars') {
      const builder = new VicBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, {});
      set(builder);
      fixture.componentInstance.bars.set(builder.build());
    } else {
      const builder = new VicGroupedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, {});
      set(builder);
      fixture.componentInstance.grouped.set(builder.build());
    }
    fixture.detectChanges();
    return fixture;
  }

  describe(`backgrounds and labels of ${kind}`, () => {
    it('report the bar at a background that has events', () => {
      const fixture = renderWith((builder) =>
        builder.backgrounds((backgrounds) => backgrounds.events(true))
      );
      const service = getInteractionService(fixture);
      moveTo(fixture, getBar(fixture, 2, 'background'));
      const hoveredMark = service.hoveredMark();
      expect(hoveredMark?.index).toBe(2);
      expect(hoveredMark?.element).toBe(getBar(fixture, 2));
      moveTo(fixture, getBar(fixture, 2));
      expect(service.hoveredMark()).toBe(hoveredMark);
    });

    it('report nothing at a background that has no events', () => {
      const fixture = renderWith((builder) =>
        builder.backgrounds((backgrounds) => backgrounds.events(false))
      );
      moveTo(fixture, getBar(fixture, 2, 'background'));
      expect(getInteractionService(fixture).hoveredMark()).toBeNull();
    });

    it('report the bar at its label', () => {
      const fixture = renderWith((builder) => builder.labels(() => undefined));
      moveTo(fixture, getBar(fixture, 2, 'label'));
      expect(getInteractionService(fixture).hoveredMark()?.index).toBe(2);
    });
  });

  describe(`BarsShowLabels on ${kind}`, () => {
    function getDisplays(fixture: ComponentFixture<unknown>): string[] {
      return [0, 2].map((row) => getBar(fixture, row, 'label').style.display);
    }

    it('shows the label of the active bar only', () => {
      const fixture = renderWith((builder) =>
        builder.labels((labels) => labels.display(false))
      );
      fixture.componentInstance.actions.set([new BarsShowLabels()]);
      fixture.detectChanges();
      expect(getDisplays(fixture)).toEqual(['none', 'none']);
      moveTo(fixture, getBar(fixture, 0));
      expect(getDisplays(fixture)).toEqual(['', 'none']);
      moveTo(fixture, getBar(fixture, 0, 'label'));
      expect(getDisplays(fixture)).toEqual(['', 'none']);
      moveTo(fixture, getBar(fixture, 2));
      expect(getDisplays(fixture)).toEqual(['none', '']);
      moveTo(fixture, getSvg(fixture));
      expect(getDisplays(fixture)).toEqual(['none', 'none']);
    });

    it('leaves labels that the config displays as they are', () => {
      const fixture = renderWith((builder) => builder.labels(() => undefined));
      fixture.componentInstance.actions.set([new BarsShowLabels()]);
      moveTo(fixture, getBar(fixture, 0));
      moveTo(fixture, getSvg(fixture));
      expect(getDisplays(fixture)).toEqual(['', '']);
    });
  });
});

describe('BarsShowLabels on stacked bars', () => {
  it('does nothing', () => {
    const fixture = render('stacked');
    fixture.componentInstance.actions.set([new BarsShowLabels()]);
    moveTo(fixture, getBar(fixture, 0));
    moveTo(fixture, getSvg(fixture));
    expect(fixture.nativeElement.querySelector('text')).toBeNull();
  });
});
