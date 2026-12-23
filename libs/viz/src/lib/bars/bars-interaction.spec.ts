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
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { NumberValue } from '../core/types/values';
import { VicGroupedBarsConfigBuilder } from '../grouped-bars/config/grouped-bars-builder';
import { GroupedBarsConfig } from '../grouped-bars/config/grouped-bars-config';
import { GroupedBarsComponent } from '../grouped-bars/grouped-bars.component';
import { VicGroupedBarsModule } from '../grouped-bars/grouped-bars.module';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import {
  InteractionAction,
  InteractionState,
} from '../interaction/interaction-action';
import { VicStackedBarsConfigBuilder } from '../stacked-bars/config/stacked-bars-builder';
import { StackedBarsConfig } from '../stacked-bars/config/stacked-bars-config';
import { StackedBarsComponent } from '../stacked-bars/stacked-bars.component';
import { VicStackedBarsModule } from '../stacked-bars/stacked-bars.module';
import { getDefined } from '../testing/get-defined';
import { BarsShowLabels } from './actions/bars-show-labels';
import { BarsInteraction } from './bars-interaction';
import { BarsComponent } from './bars.component';
import { VicBarsModule } from './bars.module';
import { VicBarsConfigBuilder } from './config/bars-builder';
import { BarsConfig } from './config/bars-config';

interface Row {
  fruit: string;
  state: string;
  value: NumberValue;
}

type Ordinal = string | number | Date;
type Interaction = BarsInteraction<Row, Ordinal>;
type Action = InteractionAction<Interaction, BarsComponent<Row, Ordinal>>;
type Kind = 'bars' | 'grouped' | 'stacked';

/** Plain bars draw only the first row of a state, so rows 0 and 2. */
const rows: Row[] = [
  { state: 'AL', fruit: 'apple', value: 10 },
  { state: 'AL', fruit: 'banana', value: 20 },
  { state: 'AK', fruit: 'apple', value: 5 },
  { state: 'AK', fruit: 'banana', value: 15 },
];

@Component({
  selector: 'vic-test-bars-interaction',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (bars(); as config) {
          <svg:g
            vic-primary-marks-bars
            [config]="config"
            [actions]="actions()"
            (hoveredChange)="hovered.push($event)"
            (pinnedChange)="pinned.push($event)"
          />
        }
        @if (grouped(); as config) {
          <svg:g
            vic-primary-grouped-bars
            [config]="config"
            [actions]="actions()"
            (hoveredChange)="hovered.push($event)"
            (pinnedChange)="pinned.push($event)"
          />
        }
        @if (stacked(); as config) {
          <svg:g
            vic-primary-marks-stacked-bars
            [config]="config"
            [actions]="actions()"
            (hoveredChange)="hovered.push($event)"
            (pinnedChange)="pinned.push($event)"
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
    .getConfig();
  readonly actions = signal<Action[]>([]);
  readonly bars = signal<BarsConfig<Row, Ordinal> | null>(null);
  readonly grouped = signal<GroupedBarsConfig<Row, Ordinal> | null>(null);
  readonly stacked = signal<StackedBarsConfig<Row, Ordinal> | null>(null);
  readonly hovered: (Interaction | null)[] = [];
  readonly pinned: (Interaction | null)[] = [];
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
          />
        }
        @if (grouped(); as config) {
          <svg:g vic-primary-grouped-bars [config]="config" />
          <svg:g
            vic-primary-grouped-bars
            [config]="config"
            [actions]="actions()"
          />
        }
        @if (stacked(); as config) {
          <svg:g vic-primary-marks-stacked-bars [config]="config" />
          <svg:g
            vic-primary-marks-stacked-bars
            [config]="config"
            [actions]="actions()"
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

/** Sets what the three builders have in common. Row `i` is drawn in a group of class `row-i`. */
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
      host.bars.set(builder.getConfig());
      break;
    }
    case 'grouped': {
      const builder = new VicGroupedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, options);
      host.grouped.set(builder.getConfig());
      break;
    }
    case 'stacked': {
      const builder = new VicStackedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, options);
      host.stacked.set(builder.getConfig());
    }
  }
}

/**
 * Adds the marks to a chart that is already drawn, so that they are in its SVG before their
 *  first draw. A mark that is drawn twice before then throws.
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

function getService(
  fixture: ComponentFixture<unknown>
): ChartInteractionService {
  return fixture.debugElement
    .query(By.directive(XyChartComponent))
    .injector.get(ChartInteractionService);
}

function getMarks(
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

/** Logs its calls as text. */
class LogAction implements Action {
  readonly log: string[] = [];

  apply(
    bar: Interaction,
    _: BarsComponent<Row, Ordinal>,
    state: InteractionState
  ): void {
    this.log.push(`apply ${bar.index} ${state}`);
  }

  remove(): void {
    this.log.push('remove');
  }

  takeLog(): string[] {
    return this.log.splice(0);
  }
}

const cases: { kind: Kind; group: number[] }[] = [
  { kind: 'bars', group: [2] },
  { kind: 'grouped', group: [2, 3] },
  { kind: 'stacked', group: [2, 3] },
];

cases.forEach(({ kind, group }) => {
  describe(`interactions of ${kind}`, () => {
    describe('what is reported', () => {
      it('describes the row of the bar', () => {
        const fixture = render(kind);
        const bar = getBar(fixture, 2);
        const [mark] = getMarks(fixture, kind);
        moveTo(fixture, bar);
        const hovered = getDefined(getService(fixture).hovered());
        expect(hovered.datum).toBe(rows[2]);
        expect(hovered.index).toBe(2);
        expect(hovered.values).toEqual({ x: 'AK', y: 5, color: 'apple' });
        expect(hovered.formatted).toEqual({
          x: 'AK',
          y: '5.0',
          color: 'APPLE',
        });
        expect(hovered.color).toBe('red');
        expect(hovered.element).toBe(bar);
        expect(hovered.config).toBe(mark.config);
      });

      it('has every bar at the same ordinal value in its group, in drawn order', () => {
        const fixture = render(kind);
        const [mark] = getMarks(fixture, kind);
        const interaction = getDefined(mark.interactionFor(2));
        expect(interaction.group.map((datum) => datum.index)).toEqual(group);
        expect(interaction.group.map((datum) => datum.datum)).toEqual(
          group.map((i) => rows[i])
        );
        expect(interaction.group[0].values).toEqual(interaction.values);
      });

      (['vertical', 'horizontal'] as const).forEach((orientation) => {
        it(`has the rectangle and the center of ${orientation} bars`, () => {
          const fixture = render(kind, { orientation });
          const [mark] = getMarks(fixture, kind);
          [0, ...group].forEach((i) => {
            const { anchor, bounds } = getDefined(mark.interactionFor(i));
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
        const [mark] = getMarks(fixture, kind);
        const { formatted, values } = getDefined(mark.interactionFor(2));
        expect(values).toEqual({ x: 5, y: 'AK', color: 'apple' });
        expect(formatted).toEqual({ x: '5.0', y: 'AK', color: 'APPLE' });
      });

      it('has a missing value as it is, formatted as an empty string', () => {
        const data = [{ ...rows[0], value: null }, rows[2]];
        const fixture = render(kind, { data });
        const [mark] = getMarks(fixture, kind);
        const { formatted, values } = getDefined(mark.interactionFor(0));
        expect(values.y).toBeNull();
        expect(formatted.y).toBe('');
      });

      it('is null for a row that is not drawn', () => {
        const data = [...rows, { ...rows[0], fruit: 'cherry' }];
        const fixture = render(kind, { data });
        const [mark] = getMarks(fixture, kind);
        [-1, 4, 5].forEach((i) => expect(mark.interactionFor(i)).toBeNull());
      });

      it('is null at anything but a bar of the mark', () => {
        const fixture = render(kind, {}, UnlistenedBarsComponent);
        const [first, second] = getMarks(fixture, kind);
        const point = { x: 0, y: 0 };
        const bar = getBar(fixture, 0);
        expect(first.interactionAt(point, bar)?.index).toBe(0);
        expect(second.interactionAt(point, bar)).toBeNull();
        expect(first.interactionAt(point, null)).toBeNull();
        expect(first.interactionAt(point, getSvg(fixture))).toBeNull();
        expect(
          first.interactionAt(point, first.elRef.nativeElement)
        ).toBeNull();
      });

      it('is null while the bars are not those of the config', () => {
        const fixture = render(kind);
        const [mark] = getMarks(fixture, kind);
        const bar = getBar(fixture, 0);
        mark.config = { ...mark.config };
        expect(mark.interactionFor(0)).toBeNull();
        expect(mark.interactionAt({ x: 0, y: 0 }, bar)).toBeNull();
        mark.drawMarks();
        expect(mark.interactionFor(0)).not.toBeNull();
      });

      it('finds the row after an action has selected the bars from their groups', () => {
        const fixture = render(kind);
        const [mark] = getMarks(fixture, kind);
        if (mark instanceof StackedBarsComponent) {
          mark.stackedBarGroups.select('rect');
        } else {
          mark.barGroups.select('rect');
        }
        moveTo(fixture, getBar(fixture, 2));
        expect(getService(fixture).hovered()?.index).toBe(2);
      });
    });

    describe('finding the row', () => {
      // B-066
      it('tells apart rows that have the same ordinal and quantitative values', () => {
        const data = [rows[0], { ...rows[1], value: rows[0].value }, rows[2]];
        const fixture = render(kind, { data });
        const service = getService(fixture);
        moveTo(fixture, getBar(fixture, 0));
        expect(service.hovered()?.datum).toBe(data[0]);
        if (kind === 'bars') {
          // The second row is not drawn, so it must not be reported for the first.
          expect(getMarks(fixture, kind)[0].interactionFor(1)).toBeNull();
          return;
        }
        moveTo(fixture, getBar(fixture, 1));
        expect(service.hovered()?.datum).toBe(data[1]);
        expect(service.hovered()?.formatted).toEqual({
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
        const hovered = getDefined(getService(fixture).hovered());
        expect(hovered.index).toBe(last);
        expect(hovered.values).toEqual(
          jasmine.objectContaining({ x: new Date(Date.UTC(2021, 0, 1)) })
        );
        expect(hovered.group.map(({ index }) => index)).toEqual(
          kind === 'bars' ? [1] : [2, 3]
        );
      });

      // B-124
      it('works with an ordinal accessor that uses the index of the row', () => {
        const fixture = render(kind, { ordinal: (_, i) => i });
        moveTo(fixture, getBar(fixture, 3));
        const hovered = getDefined(getService(fixture).hovered());
        expect(hovered.datum).toBe(rows[3]);
        expect(hovered.values).toEqual({ x: 3, y: 15, color: 'banana' });
        expect(hovered.formatted).toEqual({
          x: '3',
          y: '15.0',
          color: 'BANANA',
        });
      });
    });

    describe('outputs', () => {
      it('emit nothing until something is hovered or pinned', () => {
        const fixture = render(kind);
        moveTo(fixture, getSvg(fixture));
        expect(fixture.componentInstance.hovered).toEqual([]);
        expect(fixture.componentInstance.pinned).toEqual([]);
      });

      it('emit when the hovered bar changes', () => {
        const fixture = render(kind);
        const { hovered, pinned } = fixture.componentInstance;
        moveTo(fixture, getBar(fixture, 0));
        moveTo(fixture, getBar(fixture, 0));
        moveTo(fixture, getBar(fixture, 2));
        moveTo(fixture, getSvg(fixture));
        expect(hovered.map((bar) => bar?.index)).toEqual([0, 2, undefined]);
        expect(hovered[2]).toBeNull();
        expect(pinned).toEqual([]);
      });

      it('emit when a bar is pinned and unpinned', () => {
        const fixture = render(kind);
        const { pinned } = fixture.componentInstance;
        const service = getService(fixture);
        moveTo(fixture, getBar(fixture, 2));
        service.pin(getDefined(service.hovered()));
        fixture.detectChanges();
        service.unpin();
        fixture.detectChanges();
        expect(pinned.map((bar) => bar?.index)).toEqual([2, undefined]);
      });

      it('emit only for the interactions of the mark itself', () => {
        // The marks share a config, so only their identity tells them apart.
        const fixture = render(kind, {}, UnlistenedBarsComponent);
        const seen: string[] = [];
        getMarks(fixture, kind).forEach((mark, i) => {
          mark.hoveredChange.subscribe((bar) =>
            seen.push(`${i} hovered ${bar?.index}`)
          );
          mark.pinnedChange.subscribe((bar) =>
            seen.push(`${i} pinned ${bar?.index}`)
          );
        });
        fixture.detectChanges();
        const service = getService(fixture);
        const [first, second] = getMarks(fixture, kind).map((mark) =>
          getDefined(mark.interactionFor(0)?.element)
        );
        moveTo(fixture, first);
        service.pin(getDefined(service.hovered()));
        moveTo(fixture, second);
        expect(seen.sort()).toEqual([
          '0 hovered 0',
          '0 hovered undefined',
          '0 pinned 0',
          '1 hovered 0',
        ]);
      });

      it('emit a new interaction when the hovered bar is drawn again', () => {
        const fixture = render(kind);
        const { hovered } = fixture.componentInstance;
        moveTo(fixture, getBar(fixture, 0));
        setConfig(fixture.componentInstance, kind);
        fixture.detectChanges();
        expect(hovered.map((bar) => bar?.index)).toEqual([0, 0]);
        expect(hovered[1]?.config).toBe(getMarks(fixture, kind)[0].config);
      });
    });

    describe('actions', () => {
      let action: LogAction;
      let fixture: ComponentFixture<ListenedBarsComponent>;
      let service: ChartInteractionService;

      beforeEach(() => {
        action = new LogAction();
        fixture = render(kind, {}, UnlistenedBarsComponent);
        fixture.componentInstance.actions.set([action]);
        fixture.detectChanges();
        service = getService(fixture);
      });

      /** Returns a bar of the mark that has actions. */
      function getOwnBar(row: number): Element {
        return getDefined(
          getMarks(fixture, kind)[1].interactionFor(row)?.element
        );
      }

      it('follow the hovered bar', () => {
        moveTo(fixture, getSvg(fixture));
        expect(action.takeLog()).toEqual([]);
        moveTo(fixture, getOwnBar(0));
        moveTo(fixture, getOwnBar(0));
        expect(action.takeLog()).toEqual(['apply 0 hovered']);
        moveTo(fixture, getOwnBar(2));
        expect(action.takeLog()).toEqual(['remove', 'apply 2 hovered']);
        moveTo(fixture, getSvg(fixture));
        expect(action.takeLog()).toEqual(['remove']);
      });

      it('get the interaction and the mark', () => {
        const apply = spyOn(action, 'apply');
        const remove = spyOn(action, 'remove');
        const mark = getMarks(fixture, kind)[1];
        moveTo(fixture, getOwnBar(0));
        const hovered = getDefined(service.hovered()) as Interaction;
        expect(apply).toHaveBeenCalledOnceWith(hovered, mark, 'hovered');
        moveTo(fixture, getSvg(fixture));
        expect(remove.calls.allArgs()).toEqual([[mark] as unknown as []]);
      });

      it('follow the pinned bar while there is one', () => {
        moveTo(fixture, getOwnBar(0));
        service.pin(getDefined(service.hovered()));
        fixture.detectChanges();
        moveTo(fixture, getOwnBar(2));
        expect(action.takeLog()).toEqual([
          'apply 0 hovered',
          'remove',
          'apply 0 pinned',
        ]);
        service.unpin();
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['remove', 'apply 2 hovered']);
      });

      it('do not follow the bars of another mark', () => {
        moveTo(fixture, getBar(fixture, 0));
        expect(service.hovered()?.index).toBe(0);
        expect(action.takeLog()).toEqual([]);
        moveTo(fixture, getOwnBar(0));
        moveTo(fixture, getBar(fixture, 0));
        expect(action.takeLog()).toEqual(['apply 0 hovered', 'remove']);
      });

      it('are applied again after a draw', () => {
        moveTo(fixture, getOwnBar(0));
        action.takeLog();
        setConfig(fixture.componentInstance, kind);
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['remove', 'apply 0 hovered']);
      });

      it('are removed when the list of actions changes', () => {
        const other = new LogAction();
        moveTo(fixture, getOwnBar(0));
        action.takeLog();
        fixture.componentInstance.actions.set([other]);
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['remove']);
        expect(other.takeLog()).toEqual(['apply 0 hovered']);
      });

      it('are removed when the mark is destroyed', () => {
        moveTo(fixture, getOwnBar(0));
        action.takeLog();
        fixture.componentInstance[kind].set(null);
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['remove']);
        expect(service.hovered()).toBeNull();
      });
    });

    describe('laziness', () => {
      it('asks the marks nothing while nothing reads the interactions', () => {
        const fixture = render(kind, {}, UnlistenedBarsComponent);
        const calls = getMarks(fixture, kind).flatMap((mark) => [
          spyOn(mark, 'interactionAt').and.callThrough(),
          spyOn(mark, 'interactionFor').and.callThrough(),
        ]);
        moveTo(fixture, getBar(fixture, 0));
        setConfig(fixture.componentInstance, kind);
        fixture.detectChanges();
        getBar(fixture, 0).dispatchEvent(
          new MouseEvent('click', { bubbles: true })
        );
        fixture.detectChanges();
        calls.forEach((spy) => expect(spy).not.toHaveBeenCalled());
        getService(fixture).hovered();
        expect(calls.some((spy) => spy.calls.any())).toBeTrue();
      });

      it('stops asking when the last listener unsubscribes', () => {
        const fixture = render(kind, {}, UnlistenedBarsComponent);
        const [mark] = getMarks(fixture, kind);
        const interactionAt = spyOn(mark, 'interactionAt').and.callThrough();
        const subscription = mark.hoveredChange.subscribe(() => undefined);
        moveTo(fixture, getBar(fixture, 0));
        expect(interactionAt).toHaveBeenCalled();
        interactionAt.calls.reset();
        subscription.unsubscribe();
        moveTo(fixture, getBar(fixture, 2));
        expect(interactionAt).not.toHaveBeenCalled();
      });
    });

    it('stops reporting when the mark is destroyed', () => {
      const fixture = render(kind);
      const service = getService(fixture);
      moveTo(fixture, getBar(fixture, 0));
      service.pin(getDefined(service.hovered()));
      fixture.componentInstance[kind].set(null);
      fixture.detectChanges();
      expect(service.hovered()).toBeNull();
      expect(service.pinned()).toBeNull();
    });

    it('keeps a bar pinned when it is drawn elsewhere', () => {
      const fixture = render(kind);
      const service = getService(fixture);
      moveTo(fixture, getBar(fixture, 0));
      const before = getDefined(service.hovered());
      service.pin(before);
      setConfig(fixture.componentInstance, kind, {
        orientation: 'horizontal',
      });
      fixture.detectChanges();
      const after = getDefined(service.pinned());
      expect(after.datum).toBe(rows[0]);
      expect(after.bounds).not.toEqual(before.bounds);
    });
  });
});

describe('interactions of a stack with a missing row', () => {
  const data = rows.slice(0, 3);

  // B-125
  it('are not reported for the segment that stands in for it', () => {
    const fixture = render('stacked', { data });
    const [mark] = getMarks(fixture, 'stacked');
    const segments: Element[] = Array.from(
      fixture.nativeElement.querySelectorAll('.vic-stacked-bars-bar')
    );
    const standIns = segments.filter(
      (segment) => !getDefined(segment.parentElement).matches('[class*="row-"]')
    );
    expect(segments.length).toBe(4);
    expect(standIns.length).toBe(1);
    moveTo(fixture, standIns[0]);
    expect(getService(fixture).hovered()).toBeNull();
    expect(mark.interactionFor(2)?.group.map((datum) => datum.index)).toEqual([
      2,
    ]);
  });
});

(['bars', 'grouped'] as const).forEach((kind) => {
  function renderWith(
    set: (builder: VicBarsConfigBuilder<Row, Ordinal>) => void
  ): ComponentFixture<ListenedBarsComponent> {
    const fixture = TestBed.createComponent(ListenedBarsComponent);
    if (kind === 'bars') {
      const builder = new VicBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, {});
      set(builder);
      fixture.componentInstance.bars.set(builder.getConfig());
    } else {
      const builder = new VicGroupedBarsConfigBuilder<Row, Ordinal>();
      setShared(builder, {});
      set(builder);
      fixture.componentInstance.grouped.set(builder.getConfig());
    }
    fixture.detectChanges();
    return fixture;
  }

  describe(`backgrounds and labels of ${kind}`, () => {
    it('report the bar at a background that has events', () => {
      const fixture = renderWith((builder) =>
        builder.backgrounds((backgrounds) => backgrounds.events(true))
      );
      const service = getService(fixture);
      moveTo(fixture, getBar(fixture, 2, 'background'));
      const hovered = service.hovered();
      expect(hovered?.index).toBe(2);
      expect(hovered?.element).toBe(getBar(fixture, 2));
      moveTo(fixture, getBar(fixture, 2));
      expect(service.hovered()).toBe(hovered);
    });

    it('report nothing at a background that has no events', () => {
      const fixture = renderWith((builder) =>
        builder.backgrounds((backgrounds) => backgrounds.events(false))
      );
      moveTo(fixture, getBar(fixture, 2, 'background'));
      expect(getService(fixture).hovered()).toBeNull();
    });

    it('report the bar at its label', () => {
      const fixture = renderWith((builder) => builder.labels(() => undefined));
      moveTo(fixture, getBar(fixture, 2, 'label'));
      expect(getService(fixture).hovered()?.index).toBe(2);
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
