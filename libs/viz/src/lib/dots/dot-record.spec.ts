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
import { ExternalAction } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { getDefined } from '../testing/get-defined';
import {
  describeInteractiveMarks,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { VicHtmlTooltipModule } from '../tooltips/html-tooltip/html-tooltip.module';
import { DotsDefaultStyles } from './actions/dots-default-styles';
import { VicDotsConfigBuilder } from './config/dots-builder';
import { DotsConfig } from './config/dots-config';
import { DotRecord } from './dot-record';
import { DotsComponent } from './dots.component';
import { VicDotsModule } from './dots.module';

interface Row {
  population: NumberValue;
  rain: NumberValue;
  snow: NumberValue;
  state: string;
}

type RowRecord = DotRecord<Row>;
type Action = MarkAction<RowRecord, DotsComponent<Row>>;

const rows: Row[] = [
  { state: 'AL', rain: 10, snow: 1, population: 5 },
  { state: 'AK', rain: 20, snow: 8, population: 1 },
  { state: 'AZ', rain: 30, snow: 4, population: 7 },
];

@Component({
  selector: 'vic-test-listened-dots',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (dots(); as config) {
          <svg:g
            vic-primary-marks-dots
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
  imports: [VicChartModule, VicDotsModule],
})
class ListenedDotsComponent {
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .margin({ top: 10, right: 20, bottom: 30, left: 40 })
    .transitionDuration(0)
    .getConfig();
  readonly actions = signal<Action[]>([]);
  readonly external = signal<string | null | undefined>(null);
  readonly externalActions = signal<
    ExternalAction<string, DotsComponent<Row>>[]
  >([]);
  readonly dots = signal<DotsConfig<Row> | null>(null);
  readonly hoveredMarks: (RowRecord | null)[] = [];
  readonly pinnedMarks: (RowRecord | null)[] = [];
}

/** Two marks that share a config, with no output that is listened to. */
@Component({
  selector: 'vic-test-unlistened-dots',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (dots(); as config) {
          <svg:g vic-primary-marks-dots [config]="config" />
          <svg:g
            vic-primary-marks-dots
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
  imports: [VicChartModule, VicDotsModule],
})
class UnlistenedDotsComponent extends ListenedDotsComponent {}

@Component({
  selector: 'vic-test-dots-tooltip',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (dots(); as config) {
          <svg:g vic-primary-marks-dots [config]="config" />
        }
      </ng-container>
      <ng-template [vicHtmlTooltip]="dots()" let-dot>
        <p>{{ dot.datum.state }} {{ dot.formatted.radius }}</p>
      </ng-template>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicDotsModule, VicHtmlTooltipModule],
})
class DotsTooltipComponent extends ListenedDotsComponent {}

/** Builds dots with a quantitative radius and a categorical fill. Row `i` has the class `row-i`. */
function getBuilder(data: Row[] = rows): VicDotsConfigBuilder<Row> {
  return new VicDotsConfigBuilder<Row>()
    .data(data)
    .datumClass((d) => `row-${data.indexOf(d)}`)
    .xQuantitative((x) => x.valueAccessor((d) => d.rain).formatSpecifier('.1f'))
    .yQuantitative((y) => y.valueAccessor((d) => d.snow).formatSpecifier('.2f'))
    .radiusQuantitative((radius) =>
      radius
        .valueAccessor((d) => d.population)
        .formatSpecifier('.1f')
        .range([4, 12])
    )
    .fillCategorical((fill) =>
      fill
        .valueAccessor((d) => d.state)
        .formatFunction((d) => d.state.toLowerCase())
        .domain(['AL', 'AK', 'AZ'])
        .range(['red', 'yellow', 'blue'])
    );
}

/** Adds the marks to a chart that is already drawn, as in the specs of bars. */
function render(
  config: DotsConfig<Row> = getBuilder().getConfig(),
  type: Type<ListenedDotsComponent> = ListenedDotsComponent
): ComponentFixture<ListenedDotsComponent> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  fixture.componentInstance.dots.set(config);
  fixture.detectChanges();
  return fixture;
}

function getMarksComponents(
  fixture: ComponentFixture<unknown>
): DotsComponent<Row>[] {
  return fixture.debugElement
    .queryAll(By.directive(DotsComponent))
    .map((element) => element.componentInstance);
}

function getDot(
  fixture: ComponentFixture<unknown>,
  row: number
): SVGCircleElement {
  return getDefined<SVGCircleElement>(
    fixture.nativeElement.querySelector(`.row-${row} circle`)
  );
}

function getSvg(fixture: ComponentFixture<unknown>): SVGSVGElement {
  return fixture.nativeElement.querySelector('svg.vic-chart-svg');
}

/** Moves the pointer to an element, and lets what follows the pointer run. */
function moveTo(fixture: ComponentFixture<unknown>, element: Element): void {
  element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
  fixture.detectChanges();
}

describe('mark records of dots', () => {
  describe('what is reported', () => {
    it('describes the row of the dot', () => {
      const fixture = render();
      const [marks] = getMarksComponents(fixture);
      moveTo(fixture, getDot(fixture, 2));
      const hoveredMark = getDefined(
        getInteractionService(fixture).hoveredMark()
      );
      expect(hoveredMark.datum).toBe(rows[2]);
      expect(hoveredMark.index).toBe(2);
      expect(hoveredMark.values).toEqual({
        fill: 'AZ',
        radius: 7,
        x: 30,
        y: 4,
      });
      expect(hoveredMark.formatted).toEqual({
        fill: 'az',
        radius: '7.0',
        x: '30.0',
        y: '4.00',
      });
      expect(hoveredMark.color).toBe('blue');
      expect(hoveredMark.element).toBe(getDot(fixture, 2));
      expect(hoveredMark.config).toBe(marks.config);
    });

    it('has the dot alone in its group', () => {
      const [marks] = getMarksComponents(render());
      const markRecord = getDefined(marks.markRecordFor(1));
      expect(markRecord.group.length).toBe(1);
      expect(markRecord.group[0]).toBe(markRecord);
    });

    it('has the center and the bounding box of the dot', () => {
      const fixture = render();
      const [marks] = getMarksComponents(fixture);
      const svg = getSvg(fixture).getBoundingClientRect();
      rows.forEach((_, i) => {
        const { anchor, bounds } = getDefined(marks.markRecordFor(i));
        const drawn = getDot(fixture, i).getBoundingClientRect();
        expect(drawn.width).toBeGreaterThan(0);
        expect(bounds.width).toBeCloseTo(drawn.width, 1);
        expect(bounds.height).toBeCloseTo(drawn.height, 1);
        expect(bounds.x).toBeCloseTo(drawn.x - svg.x, 1);
        expect(bounds.y).toBeCloseTo(drawn.y - svg.y, 1);
        expect(anchor.x).toBeCloseTo(drawn.x - svg.x + drawn.width / 2, 1);
        expect(anchor.y).toBeCloseTo(drawn.y - svg.y + drawn.height / 2, 1);
      });
    });

    it('has ordinal positions, and an empty value for a fill and radius that are the same for all', () => {
      const config = new VicDotsConfigBuilder<Row>()
        .data(rows)
        .xQuantitative((x) => x.valueAccessor((d) => d.rain))
        .yOrdinal((y) => y.valueAccessor((d) => d.state))
        .fill('green')
        .radius(5)
        .getConfig();
      const [marks] = getMarksComponents(render(config));
      const dot = getDefined(marks.markRecordFor(1));
      expect(dot.values).toEqual({ fill: '', radius: '', x: 20, y: 'AK' });
      expect(dot.formatted.y).toBe('AK');
      expect(dot.color).toBe('green');
      expect(dot.bounds.width).toBe(10);
    });

    it('is null for a row that has no dot because it has no position', () => {
      const data = [rows[0], { ...rows[1], rain: null }, rows[2]];
      const fixture = render(getBuilder(data).getConfig());
      const [marks] = getMarksComponents(fixture);
      [-1, 1, 3].forEach((i) => expect(marks.markRecordFor(i)).toBeNull());
      moveTo(fixture, getDot(fixture, 2));
      expect(getInteractionService(fixture).hoveredMark()?.datum).toBe(data[2]);
    });

    it('has a missing fill or radius value as it is, formatted as an empty string', () => {
      const data = [rows[0], { ...rows[1], population: null }, rows[2]];
      const config = getBuilder(data)
        .fillCategorical(null)
        .fillQuantitative((fill) =>
          fill.valueAccessor((d) => d.population).range(['white', 'red'])
        )
        .getConfig();
      const [marks] = getMarksComponents(render(config));
      const dot = getDefined(marks.markRecordFor(1));
      expect(dot.values.fill).toBeNull();
      expect(dot.values.radius).toBeNull();
      expect(dot.formatted.fill).toBe('');
      expect(dot.formatted.radius).toBe('');
      expect(dot.color).toBe('gray');
      expect(dot.bounds.width).toBe(0);
    });

    it('is null at anything but a dot of the marks', () => {
      const fixture = render(undefined, UnlistenedDotsComponent);
      const [first, second] = getMarksComponents(fixture);
      const point = { x: 0, y: 0 };
      const dot = getDot(fixture, 0);
      expect(first.markRecordAt(point, dot)?.index).toBe(0);
      expect(second.markRecordAt(point, dot)).toBeNull();
      expect(first.markRecordAt(point, null)).toBeNull();
      expect(first.markRecordAt(point, getSvg(fixture))).toBeNull();
      expect(first.markRecordAt(point, dot.parentElement)).toBeNull();
    });

    it('is null while the dots are not those of the config', () => {
      const fixture = render();
      const [marks] = getMarksComponents(fixture);
      const dot = getDot(fixture, 0);
      marks.config = { ...marks.config };
      expect(marks.markRecordFor(0)).toBeNull();
      expect(marks.markRecordAt({ x: 0, y: 0 }, dot)).toBeNull();
      marks.drawMarks();
      expect(marks.markRecordFor(0)).not.toBeNull();
    });
  });

  it('tell apart rows that have the same values', () => {
    const data = [rows[0], { ...rows[0] }, rows[2]];
    const fixture = render(getBuilder(data).getConfig());
    const service = getInteractionService(fixture);
    [1, 0].forEach((i) => {
      moveTo(fixture, getDot(fixture, i));
      expect(service.hoveredMark()?.index).toBe(i);
      expect(service.hoveredMark()?.datum).toBe(data[i]);
    });
  });

  describeInteractiveMarks<ListenedDotsComponent>({
    marksType: DotsComponent<Row>,
    getElement: (marksElement, index) =>
      marksElement.querySelector(`.row-${index} circle`),
    redraw: (fixture, isElsewhere) => {
      const builder = getBuilder();
      if (isElsewhere) {
        builder.xQuantitative((x) => x.valueAccessor((d) => d.population));
      }
      fixture.componentInstance.dots.set(builder.getConfig());
      fixture.detectChanges();
    },
    removeMarks: (fixture) => {
      fixture.componentInstance.dots.set(null);
      fixture.detectChanges();
    },
    renderListened: () => render(),
    renderTwo: () => render(undefined, UnlistenedDotsComponent),
    setActions: (fixture, actions) =>
      fixture.componentInstance.actions.set(actions),
    setExternal: (fixture, external, externalActions) => {
      fixture.componentInstance.external.set(external);
      fixture.componentInstance.externalActions.set(externalActions);
    },
  });

  it('open a tooltip that is bound to the config of the dots', async () => {
    const fixture = render(undefined, DotsTooltipComponent);
    const getText = () =>
      document.querySelector('.vic-html-tooltip-overlay')?.textContent?.trim();
    expect(getText()).toBeUndefined();
    moveTo(fixture, getDot(fixture, 2));
    await fixture.whenStable();
    expect(getText()).toBe('AZ 7.0');
    moveTo(fixture, getSvg(fixture));
    await fixture.whenStable();
    expect(getText()).toBeUndefined();
  });
});

describe('DotsDefaultStyles', () => {
  let fixture: ComponentFixture<ListenedDotsComponent>;

  /** Returns the style of each row's dot. */
  const getFills = () => rows.map((_, i) => getDot(fixture, i).style.fill);
  /** Returns the row of each dot, in the order in which the dots are painted. */
  const getOrder = () =>
    Array.from<Element>(
      fixture.nativeElement.querySelectorAll('.vic-dots-group')
    ).map((group) => rows.findIndex((_, i) => group.matches(`.row-${i}`)));

  beforeEach(() => {
    fixture = render();
    fixture.componentInstance.actions.set([new DotsDefaultStyles<Row>()]);
    fixture.detectChanges();
  });

  it('grays the other dots and draws the active dot on top', () => {
    const gray = 'rgb(204, 204, 204)';
    moveTo(fixture, getDot(fixture, 0));
    expect(getFills()).toEqual(['', gray, gray]);
    expect(getOrder()).toEqual([1, 2, 0]);
    moveTo(fixture, getDot(fixture, 1));
    expect(getFills()).toEqual([gray, '', gray]);
    expect(getOrder()).toEqual([0, 2, 1]);
  });

  it('restores the colors and the order when no dot is active', () => {
    moveTo(fixture, getDot(fixture, 0));
    moveTo(fixture, getSvg(fixture));
    expect(getFills()).toEqual(['', '', '']);
    expect(getOrder()).toEqual([0, 1, 2]);
  });
});
