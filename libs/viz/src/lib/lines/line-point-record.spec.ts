import {
  ChangeDetectionStrategy,
  Component,
  Type,
  computed,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { VicChartModule } from '../charts/chart.module';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { NumberValue } from '../core/types/values';
import { ExternalAction } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { ChartPoint } from '../interaction/mark-record';
import {
  LogAction,
  describeInteractiveMarks,
  dispatchAt,
  getChartSvg,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { getDefined } from '../testing/get-defined';
import { VicHtmlTooltipModule } from '../tooltips/html-tooltip/html-tooltip.module';
import { LinesDefaultLinesStyles } from './actions/lines-default-lines-styles';
import { LinesDefaultMarkersStyles } from './actions/lines-default-markers-styles';
import { LinesDefaultStyles } from './actions/lines-default-styles';
import { VicLinesConfigBuilder } from './config/lines-builder';
import { LinesConfig } from './config/lines-config';
import { LinePointRecord } from './line-point-record';
import { LinesComponent } from './lines.component';
import { VicLinesModule } from './lines.module';

interface Row {
  state: string;
  x: NumberValue;
  y: NumberValue;
}

type RowRecord = LinePointRecord<Row>;
type Action = MarkAction<RowRecord, LinesComponent<Row>>;

/** The lines cross between x values of 2 and 4. The rows are not in the order of the lines. */
const rows: Row[] = [
  { state: 'AL', x: 2, y: 2 },
  { state: 'AK', x: 2, y: 8 },
  { state: 'AK', x: 4, y: 2 },
  { state: 'AL', x: 4, y: 8 },
];

@Component({
  selector: 'vic-test-listened-lines',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (lines(); as config) {
          <svg:g
            vic-primary-marks-lines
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
  imports: [VicChartModule, VicLinesModule],
})
class ListenedLinesComponent {
  /** The chart area is 100 by 100 and starts at 20, 10, so a value of 1 is 10px. */
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(130)
    .maxHeight(120)
    .margin({ top: 10, right: 10, bottom: 10, left: 20 })
    .transitionDuration(0)
    .getConfig();
  readonly actions = signal<Action[]>([]);
  readonly external = signal<string | null | undefined>(null);
  readonly externalActions = signal<
    ExternalAction<string, LinesComponent<Row>>[]
  >([]);
  readonly lines = signal<LinesConfig<Row> | null>(null);
  readonly hoveredMarks: (RowRecord | null)[] = [];
  readonly pinnedMarks: (RowRecord | null)[] = [];
}

/**
 * Two marks components with the same rows, the second drawn lower, with no output that is listened
 *  to.
 */
@Component({
  selector: 'vic-test-unlistened-lines',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (lines(); as config) {
          <svg:g vic-primary-marks-lines [config]="config" />
        }
        @if (lowerLines(); as config) {
          <svg:g
            vic-primary-marks-lines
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
  imports: [VicChartModule, VicLinesModule],
})
class UnlistenedLinesComponent extends ListenedLinesComponent {
  readonly lowerLines = computed(() =>
    this.lines()
      ? getMarkersBuilder()
          .y((y) => y.valueAccessor((d) => Number(d.y) - 1).domain([0, 10]))
          .getConfig()
      : null
  );
}

@Component({
  selector: 'vic-test-lines-tooltip',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (lines(); as config) {
          <svg:g vic-primary-marks-lines [config]="config" />
        }
      </ng-container>
      <ng-template [vicHtmlTooltip]="lines()" let-point>
        @for (item of point.group; track item.index) {
          <span>{{ item.datum.state }} {{ item.formatted.y }};</span>
        }
      </ng-template>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicLinesModule, VicHtmlTooltipModule],
})
class LinesTooltipComponent extends ListenedLinesComponent {}

/** Builds one line for each state. A point is found from less than 5px away. */
function getBuilder(data: Row[] = rows): VicLinesConfigBuilder<Row> {
  return new VicLinesConfigBuilder<Row>()
    .data(data)
    .pointerDetectionRadius(5)
    .xQuantitative((x) =>
      x
        .valueAccessor((d) => d.x)
        .domain([0, 10])
        .formatSpecifier('.1f')
    )
    .y((y) =>
      y
        .valueAccessor((d) => d.y)
        .domain([0, 10])
        .formatSpecifier('.2f')
    )
    .stroke((stroke) =>
      stroke.color((color) =>
        color
          .valueAccessor((d) => d.state)
          .formatFunction((d) => d.state.toLowerCase())
          .domain(['AL', 'AK'])
          .range(['red', 'blue'])
      )
    );
}

/** Adds point markers. The marker of row `i` has the class `row-i`. */
function getMarkersBuilder(data: Row[] = rows): VicLinesConfigBuilder<Row> {
  return getBuilder(data).pointMarkers((markers) =>
    markers
      .class((d) => `row-${data.indexOf(d)}`)
      .display((d) => d.state === 'AL')
      .radius(2)
      .growByOnHover(3)
  );
}

/** Returns the position in the chart of an x and a y value. */
function getPoint(x: number, y: number): ChartPoint {
  return { x: 20 + x * 10, y: 110 - y * 10 };
}

/** Adds the marks to a chart that is already drawn, as in the specs of bars. */
function render(
  config: LinesConfig<Row> = getMarkersBuilder().getConfig(),
  type: Type<ListenedLinesComponent> = ListenedLinesComponent
): ComponentFixture<ListenedLinesComponent> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  fixture.componentInstance.lines.set(config);
  fixture.detectChanges();
  return fixture;
}

function getMarks(fixture: ComponentFixture<unknown>): LinesComponent<Row> {
  return fixture.debugElement.query(By.directive(LinesComponent))
    .componentInstance;
}

/** Moves the pointer to an x and a y value, and lets what follows the pointer run. */
function moveTo(
  fixture: ComponentFixture<unknown>,
  x: number,
  y: number
): void {
  dispatchAt('pointermove', getChartSvg(fixture), getPoint(x, y));
  fixture.detectChanges();
}

describe('mark records of lines', () => {
  describe('what is reported', () => {
    it('describes the row of the point', () => {
      const fixture = render();
      moveTo(fixture, 4, 2);
      const hoveredMark = getDefined(
        getInteractionService(fixture).hoveredMark()
      );
      expect(hoveredMark.datum).toBe(rows[2]);
      expect(hoveredMark.index).toBe(2);
      expect(hoveredMark.values).toEqual({ color: 'AK', x: 4, y: 2 });
      expect(hoveredMark.formatted).toEqual({
        color: 'ak',
        x: '4.0',
        y: '2.00',
      });
      expect(hoveredMark.color).toBe('blue');
      expect(hoveredMark.config).toBe(getMarks(fixture).config);
    });

    it('has the point as its anchor, and bounds with no size there', () => {
      const marks = getMarks(render());
      const { anchor, bounds } = getDefined(marks.markRecordFor(2));
      expect(anchor).toEqual(getPoint(4, 2));
      expect(bounds).toEqual({ ...getPoint(4, 2), height: 0, width: 0 });
    });

    it('has the marker of the point as its element, whether or not it is displayed', () => {
      const fixture = render();
      [0, 1].forEach((i) =>
        expect(getMarks(fixture).markRecordFor(i)?.element).toBe(
          fixture.nativeElement.querySelector(`.row-${i}`)
        )
      );
    });

    it('has no element if the config has no point markers', () => {
      const fixture = render(getBuilder().getConfig());
      expect(getMarks(fixture).markRecordFor(0)?.element).toBeNull();
      fixture.componentInstance.lines.set(getMarkersBuilder().getConfig());
      fixture.detectChanges();
      expect(getMarks(fixture).markRecordFor(0)?.element).not.toBeNull();
      fixture.componentInstance.lines.set(getBuilder().getConfig());
      fixture.detectChanges();
      expect(getMarks(fixture).markRecordFor(0)?.element).toBeNull();
    });

    it('is null while the lines are not those of the config', () => {
      const marks = getMarks(render());
      marks.config = { ...marks.config };
      expect(marks.markRecordFor(0)).toBeNull();
      expect(marks.markRecordAt(getPoint(2, 2))).toBeNull();
      marks.drawMarks();
      expect(marks.markRecordFor(0)).not.toBeNull();
    });
  });

  describe('the closest point', () => {
    const getIndexAt = (config: LinesConfig<Row>, x: number, y: number) =>
      getMarks(render(config)).markRecordAt(getPoint(x, y))?.index;

    it('is the closest of the points in all lines', () => {
      const config = getBuilder().pointerDetectionRadius(80).getConfig();
      expect(getIndexAt(config, 2.4, 3)).toBe(0);
      expect(getIndexAt(config, 2.4, 7)).toBe(1);
      expect(getIndexAt(config, 3.6, 3)).toBe(2);
      expect(getIndexAt(config, 3.6, 7)).toBe(3);
    });

    it('is a point and not a place on a line, so nothing is found where two lines cross', () => {
      expect(getIndexAt(getBuilder().getConfig(), 3, 5)).toBeUndefined();
    });

    it('is the first in the data where two lines share a point', () => {
      const shared: Row[] = [
        { state: 'AL', x: 2, y: 2 },
        { state: 'AK', x: 5, y: 5 },
        { state: 'AL', x: 5, y: 5 },
      ];
      expect(getIndexAt(getBuilder(shared).getConfig(), 5, 5)).toBe(1);
    });

    it('is found only from closer than the detection radius', () => {
      const config = getBuilder().getConfig();
      expect(getIndexAt(config, 1.51, 2)).toBe(0);
      expect(getIndexAt(config, 1.49, 2)).toBeUndefined();
    });

    it('is found from anywhere between the axes if the detection radius is 0', () => {
      const config = getBuilder().pointerDetectionRadius(0).getConfig();
      expect(getIndexAt(config, 9.9, 9.9)).toBe(3);
    });

    it('is not found from outside the area between the axes', () => {
      const edge: Row[] = [{ state: 'AL', x: 0, y: 0 }];
      const config = getBuilder(edge).getConfig();
      expect(getIndexAt(config, 0.1, 0.1)).toBe(0);
      expect(getIndexAt(config, -0.1, 0.1)).toBeUndefined();
      expect(getIndexAt(config, 0.1, -0.1)).toBeUndefined();
    });

    it('tells apart rows that have the same values', () => {
      const same = [rows[0], { ...rows[0] }];
      const marks = getMarks(render(getBuilder(same).getConfig()));
      expect(marks.markRecordAt(getPoint(2, 2))?.datum).toBe(same[0]);
      expect(marks.markRecordFor(1)?.datum).toBe(same[1]);
    });
  });

  // B-157
  describe('with a detection radius of 0 and no point that can be drawn', () => {
    const cases: { name: string; data: Row[] }[] = [
      { name: 'no data', data: [] },
      {
        name: 'only rows with a missing value',
        data: [
          { state: 'AL', x: null, y: 2 },
          { state: 'AL', x: 2, y: undefined },
          { state: 'AK', x: 2, y: NaN },
        ],
      },
    ];
    cases.forEach(({ name, data }) =>
      it(`reports nothing and runs no action with ${name}`, () => {
        const fixture = render(
          getMarkersBuilder(data).pointerDetectionRadius(0).getConfig()
        );
        const action = new LogAction();
        fixture.componentInstance.actions.set([
          action,
          new LinesDefaultStyles<Row>(),
        ]);
        fixture.detectChanges();
        moveTo(fixture, 5, 5);
        expect(getInteractionService(fixture).hoveredMark()).toBeNull();
        expect(fixture.componentInstance.hoveredMarks).toEqual([]);
        expect(action.takeLog()).toEqual([]);
      })
    );
  });

  describe('rows that have no point', () => {
    const data: Row[] = [
      { state: 'AL', x: 2, y: 5 },
      { state: 'AL', x: 4, y: null },
      { state: 'AL', x: 6, y: 5 },
      { state: 'AK', x: 4, y: 8 },
      { state: 'AZ', x: 4, y: 6 },
    ];
    let marks: LinesComponent<Row>;

    beforeEach(() => {
      marks = getMarks(
        render(getBuilder(data).pointerDetectionRadius(0).getConfig())
      );
    });

    it('have no mark record', () => {
      [-1, 1, 4, 5].forEach((i) => expect(marks.markRecordFor(i)).toBeNull());
    });

    it('are not found, not even where a scale places a missing value', () => {
      expect(marks.markRecordAt(getPoint(4, 0.1))?.index).not.toBe(1);
      expect(marks.markRecordAt(getPoint(4, 5.9))?.index).not.toBe(4);
    });

    it('are not in the group of a point at the same x value', () => {
      const { group } = getDefined(marks.markRecordFor(3));
      expect(group.map(({ index }) => index)).toEqual([3]);
    });
  });

  describe('group', () => {
    it('has the points of all lines at the same x value, by line', () => {
      const data: Row[] = [
        { state: 'AL', x: 2, y: 1 },
        { state: 'AK', x: 4, y: 2 },
        { state: 'AL', x: 4, y: 3 },
        { state: 'AK', x: 4.001, y: 4 },
        { state: 'AL', x: 4, y: 5 },
      ];
      const marks = getMarks(render(getBuilder(data).getConfig()));
      const markRecord = getDefined(marks.markRecordFor(1));
      const { group } = markRecord;
      expect(group.map((item) => item.index)).toEqual([2, 4, 1]);
      expect(group[2]).toBe(markRecord);
      group.forEach((record) => {
        expect(record.group).toBe(group);
        expect(record).toEqual(getDefined(marks.markRecordFor(record.index)));
      });
      expect(group[0].datum).toBe(data[2]);
      expect(group[0].color).toBe('red');
    });

    it('stays in the order of the lines while an action raises one', () => {
      const fixture = render();
      fixture.componentInstance.actions.set([new LinesDefaultStyles<Row>()]);
      fixture.detectChanges();
      moveTo(fixture, 2, 2);
      const { group } = getDefined(getMarks(fixture).markRecordFor(1));
      expect(group.map(({ index }) => index)).toEqual([0, 1]);
    });

    it('compares dates by their time', () => {
      const config = getBuilder()
        .xDate((x) => x.valueAccessor((d) => new Date(2020, Number(d.x))))
        .getConfig();
      const point = getDefined(getMarks(render(config)).markRecordFor(3));
      expect(point.values.x).toEqual(new Date(2020, 4));
      expect(point.group.map(({ index }) => index)).toEqual([3, 2]);
    });
  });

  describeInteractiveMarks<ListenedLinesComponent>({
    marksType: LinesComponent<Row>,
    getElement: (marksElement) => marksElement.closest('svg'),
    getPoint: (marksElement, index) => {
      const marker = getDefined(marksElement.querySelector(`.row-${index}`));
      return {
        x: Number(marker.getAttribute('cx')),
        y: Number(marker.getAttribute('cy')),
      };
    },
    redraw: (fixture, isElsewhere) => {
      const builder = getMarkersBuilder();
      if (isElsewhere) {
        builder.y((y) => y.valueAccessor((d) => d.x).domain([0, 5]));
      }
      fixture.componentInstance.lines.set(builder.getConfig());
      fixture.detectChanges();
    },
    removeMarks: (fixture) => {
      fixture.componentInstance.lines.set(null);
      fixture.detectChanges();
    },
    renderListened: () => render(),
    renderTwo: () => render(undefined, UnlistenedLinesComponent),
    setActions: (fixture, actions) =>
      fixture.componentInstance.actions.set(actions),
    setExternal: (fixture, external, externalActions) => {
      fixture.componentInstance.external.set(external);
      fixture.componentInstance.externalActions.set(externalActions);
    },
  });

  it('open a tooltip that is bound to the config of the lines', async () => {
    const fixture = render(undefined, LinesTooltipComponent);
    const getText = () =>
      document
        .querySelector('.vic-html-tooltip-overlay')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim();
    expect(getText()).toBeUndefined();
    moveTo(fixture, 4, 2);
    await fixture.whenStable();
    expect(getText()).toBe('AL 8.00;AK 2.00;');
    moveTo(fixture, 9, 9);
    await fixture.whenStable();
    expect(getText()).toBeUndefined();
  });
});

describe('the default styles of lines', () => {
  const GRAY = 'rgb(221, 221, 221)';

  function renderWith(
    action: Action,
    config?: LinesConfig<Row>
  ): ComponentFixture<ListenedLinesComponent> {
    const fixture = render(config);
    fixture.componentInstance.actions.set([action]);
    fixture.detectChanges();
    return fixture;
  }

  const getAll = <T extends Element>(
    fixture: ComponentFixture<unknown>,
    selector: string
  ): T[] => Array.from(fixture.nativeElement.querySelectorAll(selector));

  /**
   * Returns the color and the stroke style of each line, in the order in which they are painted.
   */
  const getStrokes = (fixture: ComponentFixture<unknown>) =>
    getAll<SVGPathElement>(fixture, '.vic-lines-line').map((line) => [
      line.getAttribute('stroke'),
      line.style.stroke,
    ]);

  /**
   * Returns the row, the radius and the display of each marker, in the order in which they are
   *  painted.
   */
  const getMarkers = (fixture: ComponentFixture<unknown>) =>
    getAll<SVGCircleElement>(fixture, '.vic-lines-marker').map((marker) =>
      [
        marker.classList[1],
        marker.getAttribute('r'),
        marker.style.display,
      ].join(' ')
    );

  const drawnMarkers = [
    'row-0 2 block',
    'row-3 2 block',
    'row-1 2 none',
    'row-2 2 none',
  ];

  it('LinesDefaultLinesStyles grays the other lines and draws the line of the active point on top', () => {
    const fixture = renderWith(new LinesDefaultLinesStyles<Row>());
    const drawn = [
      ['red', ''],
      ['blue', ''],
    ];
    expect(getStrokes(fixture)).toEqual(drawn);
    moveTo(fixture, 2, 2);
    expect(getStrokes(fixture)).toEqual([
      ['blue', GRAY],
      ['red', ''],
    ]);
    moveTo(fixture, 2, 8);
    expect(getStrokes(fixture)).toEqual([
      ['red', GRAY],
      ['blue', ''],
    ]);
    expect(getMarkers(fixture)).toEqual(drawnMarkers);
    moveTo(fixture, 9, 9);
    expect(getStrokes(fixture)).toEqual(drawn);
  });

  it('LinesDefaultMarkersStyles shows and enlarges the marker of the active point only', () => {
    const fixture = renderWith(new LinesDefaultMarkersStyles<Row>());
    expect(getMarkers(fixture)).toEqual(drawnMarkers);
    moveTo(fixture, 2, 8);
    expect(getMarkers(fixture)).toEqual([
      'row-0 2 none',
      'row-3 2 none',
      'row-2 2 none',
      'row-1 5 block',
    ]);
    expect(getStrokes(fixture).map(([, style]) => style)).toEqual(['', '']);
    moveTo(fixture, 9, 9);
    expect(getMarkers(fixture)).toEqual(drawnMarkers);
  });

  it('LinesDefaultMarkersStyles keeps the label of a line above its markers', () => {
    const fixture = renderWith(
      new LinesDefaultMarkersStyles<Row>(),
      getMarkersBuilder().labelLines(true).getConfig()
    );
    const getNames = () =>
      getAll<Element>(fixture, '.vic-lines-group:first-child > *').map(
        (element) => element.tagName
      );
    const drawn = ['path', 'circle', 'circle', 'text'];
    expect(getNames()).toEqual(drawn);
    moveTo(fixture, 4, 8);
    expect(getNames()).toEqual(['path', 'circle', 'text', 'circle']);
    moveTo(fixture, 9, 9);
    expect(getNames()).toEqual(drawn);
  });

  it('LinesDefaultStyles does both', () => {
    const fixture = renderWith(new LinesDefaultStyles<Row>());
    moveTo(fixture, 4, 2);
    expect(getStrokes(fixture)).toEqual([
      ['red', GRAY],
      ['blue', ''],
    ]);
    expect(getMarkers(fixture)).toContain('row-2 5 block');
    moveTo(fixture, 9, 9);
    expect(getStrokes(fixture).map(([, style]) => style)).toEqual(['', '']);
    expect(getMarkers(fixture)).toEqual(drawnMarkers);
  });

  it('LinesDefaultStyles styles the lines if there are no point markers', () => {
    const fixture = renderWith(
      new LinesDefaultStyles<Row>(),
      getBuilder().getConfig()
    );
    moveTo(fixture, 2, 2);
    expect(getStrokes(fixture)).toEqual([
      ['blue', GRAY],
      ['red', ''],
    ]);
  });
});

describe('the external actions of lines', () => {
  const GRAY = 'rgb(221, 221, 221)';

  /** Grays every line but the one for a state. */
  class HighlightState implements ExternalAction<string, LinesComponent<Row>> {
    apply(state: string, lines: LinesComponent<Row>): void {
      lines.lineGroups
        .filter(([category]) => category !== state)
        .selectAll('path')
        .style('stroke', '#ddd');
    }

    remove(lines: LinesComponent<Row>): void {
      lines.lineGroups.selectAll('path').style('stroke', null);
    }
  }

  function renderHighlighted(
    external: string | null | undefined
  ): ComponentFixture<ListenedLinesComponent> {
    const fixture = TestBed.createComponent(UnlistenedLinesComponent);
    const host = fixture.componentInstance;
    host.actions.set([new LinesDefaultStyles<Row>()]);
    host.external.set(external);
    host.externalActions.set([new HighlightState()]);
    fixture.detectChanges();
    host.lines.set(getMarkersBuilder().getConfig());
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Returns the stroke that is set on each line of the second marks component, for AL and then AK.
   */
  function getStrokes(fixture: ComponentFixture<unknown>): string[] {
    const [, marks] = fixture.debugElement.queryAll(
      By.directive(LinesComponent)
    );
    const strokes = new Map<string, string>();
    (marks.componentInstance as LinesComponent<Row>).lineGroups.each(function ([
      category,
    ]) {
      strokes.set(
        category,
        getDefined(this.querySelector('path')).style.stroke
      );
    });
    return ['AL', 'AK'].map((state) => getDefined(strokes.get(state)));
  }

  function setExternal(
    fixture: ComponentFixture<ListenedLinesComponent>,
    external: string | null | undefined
  ): void {
    fixture.componentInstance.external.set(external);
    fixture.detectChanges();
  }

  it('style the lines from the first draw on, and after another draw', () => {
    const fixture = renderHighlighted('AK');
    expect(getStrokes(fixture)).toEqual([GRAY, '']);
    fixture.componentInstance.lines.set(getMarkersBuilder().getConfig());
    fixture.detectChanges();
    expect(getStrokes(fixture)).toEqual([GRAY, '']);
  });

  it('style nothing while the value is null or undefined', () => {
    [null, undefined].forEach((empty) => {
      const fixture = renderHighlighted(empty);
      expect(getStrokes(fixture)).toEqual(['', '']);
      setExternal(fixture, 'AL');
      expect(getStrokes(fixture)).toEqual(['', GRAY]);
      setExternal(fixture, empty);
      expect(getStrokes(fixture)).toEqual(['', '']);
    });
  });

  it('are applied for an empty string, which is a value', () => {
    expect(getStrokes(renderHighlighted(''))).toEqual([GRAY, GRAY]);
  });

  it('give way to the actions during a hover, and come back after it', () => {
    const fixture = renderHighlighted('AK');
    // The row of AL at an x value of 4, whose point the second marks component draws at 7.
    moveTo(fixture, 4, 7);
    expect(getStrokes(fixture)).toEqual(['', GRAY]);
    setExternal(fixture, 'AL');
    expect(getStrokes(fixture)).toEqual(['', GRAY]);
    setExternal(fixture, 'AK');
    moveTo(fixture, 9, 9);
    expect(getStrokes(fixture)).toEqual([GRAY, '']);
    setExternal(fixture, null);
    expect(getStrokes(fixture)).toEqual(['', '']);
  });

  it('do not style another marks component in the chart', () => {
    const fixture = renderHighlighted('AK');
    expect(
      getMarks(fixture)
        .lineGroups.selectAll<SVGPathElement, unknown>('path')
        .nodes()
        .map((path) => path.style.stroke)
    ).toEqual(['', '']);
  });
});
