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
import { VicHtmlTooltipModule } from '../tooltips/html-tooltip/html-tooltip.module';
import { VicHtmlTooltipConfigBuilder } from '../tooltips/html-tooltip/config/html-tooltip-builder';
import { ExternalAction } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { ActiveMarkTemplateDirective } from '../interaction/active-mark-template.directive';
import { ChartPoint } from '../interaction/mark-record';
import {
  describeInteractiveMarks,
  dispatchAt,
  getChartSvg,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { getDefined } from '../testing/get-defined';
import { VicStackedAreaConfigBuilder } from './config/stacked-area-builder';
import { StackedAreaConfig } from './config/stacked-area-config';
import { StackedAreaSliceRecord } from './stacked-area-slice-record';
import { StackedAreaComponent } from './stacked-area.component';
import { VicStackedAreaModule } from './stacked-area.module';

interface Row {
  state: string;
  x: NumberValue;
  y: NumberValue;
}

type RowRecord = StackedAreaSliceRecord<Row, string>;
type Action = MarkAction<RowRecord, StackedAreaComponent<Row, string>>;

/** AL is at the bottom of the stack. The rows are not in the order of the areas. */
const rows: Row[] = [
  { state: 'AK', x: 2, y: 4 },
  { state: 'AL', x: 2, y: 2 },
  { state: 'AL', x: 6, y: 3 },
  { state: 'AK', x: 6, y: 5 },
];

@Component({
  selector: 'vic-test-listened-areas',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (areas(); as config) {
          <svg:g
            vic-primary-marks-stacked-area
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
  imports: [VicChartModule, VicStackedAreaModule],
})
class ListenedAreasComponent {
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
    ExternalAction<string, StackedAreaComponent<Row, string>>[]
  >([]);
  readonly areas = signal<StackedAreaConfig<Row, string> | null>(null);
  readonly hoveredMarks: (RowRecord | null)[] = [];
  readonly pinnedMarks: (RowRecord | null)[] = [];
}

/** Two marks that share a config, with no output that is listened to. */
@Component({
  selector: 'vic-test-unlistened-areas',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (areas(); as config) {
          <svg:g vic-primary-marks-stacked-area [config]="config" />
          <svg:g
            vic-primary-marks-stacked-area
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
  imports: [VicChartModule, VicStackedAreaModule],
})
class UnlistenedAreasComponent extends ListenedAreasComponent {}

@Component({
  selector: 'vic-test-areas-templates',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (areas(); as config) {
          <svg:g vic-primary-marks-stacked-area [config]="config" />
        }
        <ng-template [vicActiveMark]="areas()" let-area>
          <svg:line
            class="segment"
            [attr.x1]="area.bounds.x"
            [attr.x2]="area.bounds.x"
            [attr.y1]="area.bounds.y"
            [attr.y2]="area.bounds.y + area.bounds.height"
          />
        </ng-template>
      </ng-container>
      <ng-template
        [vicHtmlTooltip]="areas()"
        [vicHtmlTooltipOptions]="options()"
        let-area
      >
        <b>{{ area.formatted.color }}</b>
        @for (item of area.group; track item.index) {
          <span>{{ item.values.color }} {{ item.formatted.y }};</span>
        }
      </ng-template>
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActiveMarkTemplateDirective,
    VicChartModule,
    VicHtmlTooltipModule,
    VicStackedAreaModule,
  ],
})
class AreasTemplatesComponent extends ListenedAreasComponent {
  readonly options = signal(
    new VicHtmlTooltipConfigBuilder<RowRecord>().pinOnClick(true).getConfig()
  );
}

type Builder = VicStackedAreaConfigBuilder<Row, string>;

/** Builds an area for AL and one for AK, on domains of 0 to 10. */
function getBuilder(data: Row[] = rows): Builder {
  return new VicStackedAreaConfigBuilder<Row, string>()
    .data(data)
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
    .color((color) =>
      color
        .valueAccessor((d) => d.state)
        .formatFunction((d) => d.state.toLowerCase())
        .domain(['AL', 'AK'])
        .range(['red', 'blue'])
    );
}

/** Returns the position in the chart of an x and a stacked y value. */
function getPoint(x: number, y: number): ChartPoint {
  return { x: 20 + x * 10, y: 110 - y * 10 };
}

/** Adds the marks to a chart that is already drawn, as in the specs of bars. */
function render(
  config: StackedAreaConfig<Row, string> = getBuilder().getConfig(),
  type: Type<ListenedAreasComponent> = ListenedAreasComponent
): ComponentFixture<ListenedAreasComponent> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  fixture.componentInstance.areas.set(config);
  fixture.detectChanges();
  return fixture;
}

function getMarks(
  fixture: ComponentFixture<unknown>
): StackedAreaComponent<Row, string> {
  return fixture.debugElement.query(By.directive(StackedAreaComponent))
    .componentInstance;
}

/** Returns the area of a category, by its place in the color domain. */
function getArea(
  fixture: ComponentFixture<unknown>,
  i: number
): SVGPathElement {
  return getDefined(
    fixture.nativeElement.querySelectorAll('.vic-stacked-area-area')[i]
  );
}

/**
 * Returns the index of what is found at an x and a stacked y value, with the pointer on an area.
 */
function getIndexAt(
  fixture: ComponentFixture<unknown>,
  x: number,
  y: number
): number | undefined {
  return getMarks(fixture).markRecordAt(getPoint(x, y), getArea(fixture, 0))
    ?.index;
}

describe('mark records of a stacked area', () => {
  describe('what is reported', () => {
    it('describes the row of the area at the closest x value', () => {
      const fixture = render();
      dispatchAt('pointermove', getArea(fixture, 1), getPoint(5, 5));
      const hoveredMark = getDefined(
        getInteractionService(fixture).hoveredMark()
      );
      expect(hoveredMark.datum).toBe(rows[3]);
      expect(hoveredMark.index).toBe(3);
      expect(hoveredMark.values).toEqual({ color: 'AK', x: 6, y: 5 });
      expect(hoveredMark.formatted).toEqual({
        color: 'ak',
        x: '6.0',
        y: '5.00',
      });
      expect(hoveredMark.color).toBe('blue');
      expect(hoveredMark.config).toBe(getMarks(fixture).config);
      expect(hoveredMark.element).toBe(getArea(fixture, 1));
    });

    it('has the segment of the area as its bounds, and the top of it as its anchor', () => {
      const { anchor, bounds } = getDefined(
        getMarks(render()).markRecordFor(0)
      );
      expect(anchor).toEqual(getPoint(2, 6));
      expect(bounds).toEqual({ ...getPoint(2, 6), height: 40, width: 0 });
    });

    it('has the domain value as text if the color dimension has no format', () => {
      const config = getBuilder()
        .color((color) => color.valueAccessor((d) => d.state))
        .getConfig();
      expect(getMarks(render(config)).markRecordFor(0)?.formatted.color).toBe(
        'AK'
      );
    });

    it('is null while the areas are not those of the config', () => {
      const fixture = render();
      const marks = getMarks(fixture);
      marks.config = { ...marks.config };
      expect(marks.markRecordFor(0)).toBeNull();
      expect(getIndexAt(fixture, 2, 1)).toBeUndefined();
      marks.drawMarks();
      expect(marks.markRecordFor(0)).not.toBeNull();
    });
  });

  describe('the hovered slice', () => {
    it('is the one that has the y position of the pointer at the closest x value', () => {
      const fixture = render();
      expect(getIndexAt(fixture, 3.9, 1)).toBe(1);
      expect(getIndexAt(fixture, 3.9, 3)).toBe(0);
      expect(getIndexAt(fixture, 4.1, 1)).toBe(2);
      expect(getIndexAt(fixture, 4.1, 7)).toBe(3);
    });

    it('is not found where no area is at the closest x value, though the pointer is on one', () => {
      // The top of the stack is at 6.98 here, and at 6 at the closest x value.
      expect(getIndexAt(render(), 3.9, 6.5)).toBeUndefined();
    });

    it('is at the x value that is first in the data if two are equally close', () => {
      expect(getIndexAt(render(), 4, 1)).toBe(1);
      const reversed = getBuilder([...rows].reverse()).getConfig();
      const fixture = render(reversed);
      const index = getDefined(getIndexAt(fixture, 4, 1));
      expect(reversed.spec.data[index]).toBe(rows[2]);
    });

    it('is found only with the pointer on an area of the marks', () => {
      const fixture = render();
      const marks = getMarks(fixture);
      const point = getPoint(2, 1);
      expect(marks.markRecordAt(point, getChartSvg(fixture))).toBeNull();
      expect(marks.markRecordAt(point, null)).toBeNull();
      expect(marks.markRecordAt(point, getArea(fixture, 0))).not.toBeNull();
    });

    it('is not found from outside the area between the axes', () => {
      const fixture = render(
        getBuilder([
          { state: 'AL', x: 0, y: 5 },
          { state: 'AL', x: 10, y: 5 },
        ]).getConfig()
      );
      expect(getIndexAt(fixture, 0.1, 1)).toBe(0);
      expect(getIndexAt(fixture, -0.1, 1)).toBeUndefined();
      expect(getIndexAt(fixture, 10.1, 1)).toBeUndefined();
    });

    it('is found by its category if a categorical order is set', () => {
      const fixture = render(
        getBuilder().categoricalOrder(['AL', 'AK']).getConfig()
      );
      expect(getIndexAt(fixture, 2, 1)).toBe(0);
      expect(getIndexAt(fixture, 2, 5)).toBe(1);
      expect(getMarks(fixture).markRecordFor(1)?.element).toBe(
        getArea(fixture, 1)
      );
    });

    it('is found if it has a negative value, with bounds from top to bottom', () => {
      const fixture = render(
        getBuilder([
          { state: 'AL', x: 2, y: -4 },
          { state: 'AL', x: 6, y: -4 },
        ])
          .y((y) => y.valueAccessor((d) => d.y).domain([-10, 0]))
          .getConfig()
      );
      // The domain is 10 lower than that of `getPoint`.
      expect(getIndexAt(fixture, 2, 8)).toBe(0);
      expect(getMarks(fixture).markRecordFor(0)?.bounds).toEqual({
        ...getPoint(2, 10),
        height: 40,
        width: 0,
      });
    });
  });

  // B-145
  it('finds the area near an x value that only rows that have no slice have', () => {
    const fixture = render(
      getBuilder([
        { state: 'AZ', x: 3, y: 1 },
        { state: 'AZ', x: 5, y: 1 },
        ...rows,
      ]).getConfig()
    );
    expect(getIndexAt(fixture, 3, 1)).toBe(3);
    expect(getIndexAt(fixture, 5, 1)).toBe(4);
  });

  // B-146
  it('finds the area at a click that no pointer move came before', () => {
    const fixture = render();
    const clicked: (number | undefined)[] = [];
    getInteractionService(fixture).onClick(({ markRecord }) =>
      clicked.push(markRecord?.index)
    );
    dispatchAt('click', getArea(fixture, 0), getPoint(6, 1));
    dispatchAt('click', getChartSvg(fixture), getPoint(9, 9));
    expect(clicked).toEqual([2, undefined]);
  });

  describe('rows', () => {
    const getGroup = (data: Row[], index: number) =>
      getMarks(render(getBuilder(data).getConfig()))
        .markRecordFor(index)
        ?.group.map((item) => item.index);

    it('that have no slice have no mark record and are in no group', () => {
      const data: Row[] = [
        ...rows,
        { state: 'AZ', x: 2, y: 1 },
        { state: 'AL', x: null, y: 1 },
        { state: 'AL', x: 2, y: 9 },
      ];
      const marks = getMarks(render(getBuilder(data).getConfig()));
      [-1, 4, 5, 6, 7].forEach((i) =>
        expect(marks.markRecordFor(i)).toBeNull()
      );
      expect(getGroup(data, 0)).toEqual([1, 0]);
    });

    it('with no y value are in the group and have bounds with no height', () => {
      const data: Row[] = [...rows, { state: 'AL', x: 4, y: null }];
      const marks = getMarks(render(getBuilder(data).getConfig()));
      const missing = getDefined(marks.markRecordFor(4));
      expect(missing.values.y).toBeNull();
      expect(missing.formatted.y).toBe('');
      expect(missing.bounds).toEqual({
        ...getPoint(4, 0),
        height: 0,
        width: 0,
      });
    });

    it('that are missing for a category leave it out of the group', () => {
      expect(getGroup([rows[1], rows[2], rows[3]], 0)).toEqual([0]);
      expect(getGroup([rows[1], rows[2], rows[3]], 2)).toEqual([1, 2]);
    });
  });

  it('reports nothing if there are no data', () => {
    const fixture = render(getBuilder([]).getConfig());
    expect(getIndexAt(fixture, 5, 5)).toBeUndefined();
    expect(getMarks(fixture).markRecordFor(0)).toBeNull();
  });

  describe('group', () => {
    it('has the slice of every category at the x value, in the order of the areas', () => {
      const marks = getMarks(render());
      const markRecord = getDefined(marks.markRecordFor(0));
      const { group } = markRecord;
      expect(group.map((item) => item.index)).toEqual([1, 0]);
      expect(group[1]).toBe(markRecord);
      group.forEach((record) => {
        expect(record.group).toBe(group);
        expect(record).toEqual(getDefined(marks.markRecordFor(record.index)));
      });
      expect(group[0].datum).toBe(rows[1]);
      expect(group[0].color).toBe('red');
    });

    it('is in the order of the areas if a categorical order is set', () => {
      const config = getBuilder().categoricalOrder(['AL', 'AK']).getConfig();
      const { group } = getDefined(getMarks(render(config)).markRecordFor(0));
      expect(group.map(({ index }) => index)).toEqual([0, 1]);
    });

    it('compares dates by their time', () => {
      const config = getBuilder()
        .xDate((x) => x.valueAccessor((d) => new Date(2020, Number(d.x))))
        .getConfig();
      const { group, values } = getDefined(
        getMarks(render(config)).markRecordFor(3)
      );
      expect(values.x).toEqual(new Date(2020, 6));
      expect(group.map(({ index }) => index)).toEqual([2, 3]);
    });
  });

  describeInteractiveMarks<ListenedAreasComponent>({
    marksType: StackedAreaComponent<Row, string>,
    getElement: (marksElement, index) =>
      marksElement.querySelectorAll('.vic-stacked-area-area')[
        rows[index].state === 'AL' ? 0 : 1
      ],
    // The middle of the area at the row, in the config of `getBuilder`.
    getPoint: (_, index) => (index === 0 ? getPoint(2, 4) : getPoint(6, 1.5)),
    redraw: (fixture, isElsewhere) => {
      const builder = getBuilder();
      if (isElsewhere) {
        builder.y((y) => y.valueAccessor((d) => d.y).domain([0, 20]));
      }
      fixture.componentInstance.areas.set(builder.getConfig());
      fixture.detectChanges();
    },
    removeMarks: (fixture) => {
      fixture.componentInstance.areas.set(null);
      fixture.detectChanges();
    },
    renderListened: () => render(),
    renderTwo: () => render(undefined, UnlistenedAreasComponent),
    setActions: (fixture, actions) =>
      fixture.componentInstance.actions.set(actions),
    setExternal: (fixture, external, externalActions) => {
      fixture.componentInstance.external.set(external);
      fixture.componentInstance.externalActions.set(externalActions);
    },
  });

  it('show a tooltip and draw a template that are bound to the config', async () => {
    const fixture = render(undefined, AreasTemplatesComponent);
    const getText = () =>
      document
        .querySelector('.vic-html-tooltip-overlay')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim();
    const getSegment = () =>
      fixture.nativeElement.querySelector('.segment') as Element | null;
    expect(getText()).toBeUndefined();
    dispatchAt('pointermove', getArea(fixture, 0), getPoint(6, 1));
    await fixture.whenStable();
    expect(getText()).toBe('alAL 3.00;AK 5.00;');
    expect(
      ['x1', 'x2', 'y1', 'y2'].map((name) => getSegment()?.getAttribute(name))
    ).toEqual(['80', '80', '80', '110']);
    dispatchAt('pointermove', getChartSvg(fixture), getPoint(9, 9));
    await fixture.whenStable();
    expect(getText()).toBeUndefined();
    expect(getSegment()).toBeNull();
    // B-146
    dispatchAt('click', getArea(fixture, 1), getPoint(6, 5));
    await fixture.whenStable();
    expect(getInteractionService(fixture).pinnedMark()?.index).toBe(3);
    expect(getText()).toBe('akAL 3.00;AK 5.00;');
  });

  it('can have a tooltip at the top or the bottom of the chart, at the hovered x value', async () => {
    const fixture = render(undefined, AreasTemplatesComponent);
    // Room for a tooltip above the chart.
    fixture.nativeElement.style.padding = '100px';
    const host = fixture.componentInstance as AreasTemplatesComponent;
    /** Returns the bottom center of the tooltip, in chart coordinates. */
    const getTip = () => {
      const svg = getChartSvg(fixture).getBoundingClientRect();
      const panel = getDefined(
        document.querySelector('.vic-html-tooltip-overlay')
      ).getBoundingClientRect();
      return {
        x: panel.x + panel.width / 2 - svg.x,
        y: panel.bottom - svg.y,
      };
    };
    // The chart area is from 10 to 110.
    for (const y of [10, 110]) {
      host.options.set(
        new VicHtmlTooltipConfigBuilder<RowRecord>()
          .anchor(({ anchor }) => ({ x: anchor.x, y }))
          .offset({ y: 0 })
          .getConfig()
      );
      for (const area of [0, 1]) {
        dispatchAt(
          'pointermove',
          getArea(fixture, area),
          getPoint(6, area ? 5 : 1)
        );
        await fixture.whenStable();
        expect(getTip().x).toBeCloseTo(80, 0);
        expect(getTip().y).toBeCloseTo(y, 0);
      }
    }
  });
});
