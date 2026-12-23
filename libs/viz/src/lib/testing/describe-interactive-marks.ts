import { OutputRef, Type } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ExternalAction } from '../interaction/external-action';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { MarkAction, ActiveMarkState } from '../interaction/mark-action';
import { InteractiveMarks } from '../interaction/interactive-marks';
import { ChartPoint, MarkRecord } from '../interaction/mark-record';
import { getDefined } from './get-defined';

/** Logs its calls as text. */
export class LogAction implements MarkAction<MarkRecord, unknown> {
  readonly log: string[] = [];

  apply(markRecord: MarkRecord, _: unknown, state: ActiveMarkState): void {
    this.log.push(`apply ${markRecord.index} ${state}`);
  }

  remove(): void {
    this.log.push('remove');
  }

  takeLog(): string[] {
    return this.log.splice(0);
  }
}

/** Logs its calls as text. */
export class LogExternalAction implements ExternalAction<string, unknown> {
  constructor(readonly log: string[] = []) {}

  apply(external: string): void {
    this.log.push(`apply external ${external}`);
  }

  remove(): void {
    this.log.push('remove external');
  }

  takeLog(): string[] {
    return this.log.splice(0);
  }
}

/** A component whose chart has one marks component, with outputs that add to these lists. */
export interface ListenedMarksHost {
  readonly hoveredMarks: readonly (MarkRecord | null)[];
  readonly pinnedMarks: readonly (MarkRecord | null)[];
}

export type TestedMarks = InteractiveMarks & {
  readonly config: unknown;
  readonly hoveredMarkChange: OutputRef<MarkRecord | null>;
  readonly pinnedMarkChange: OutputRef<MarkRecord | null>;
};

/**
 * What the shared cases need to know of a marks component, which must have marks for the rows 0
 *  and 2.
 */
export interface InteractiveMarksHarness<THost extends ListenedMarksHost> {
  readonly marksType: Type<TestedMarks>;
  /**
   * Returns the element that the pointer is on when it is at the mark of a row. For a marks
   *  component that finds its marks by distance, this can be any element in the chart.
   */
  getElement(marksElement: Element, index: number): Element | null;
  /**
   * Returns the point where the pointer is when it is at the mark of a row. Only for marks
   *  components that find their marks by distance. Must not call a method of the component.
   */
  getPoint?(marksElement: Element, index: number): ChartPoint;
  /** Gives the marks a new config with the same rows, whose marks are drawn elsewhere if asked. */
  redraw(fixture: ComponentFixture<THost>, isElsewhere?: boolean): void;
  removeMarks(fixture: ComponentFixture<THost>): void;
  /** Draws one marks component, with its outputs listened to. */
  renderListened(): ComponentFixture<THost>;
  /**
   * Draws two marks that share a config, with no output that is listened to. The actions and
   *  external actions belong to the second. Marks components that find their marks by distance have
   *  configs that place the marks of the same rows apart from each other, because a shared config
   *  puts both at the same distance.
   */
  renderTwo(): ComponentFixture<THost>;
  setActions(fixture: ComponentFixture<THost>, actions: LogAction[]): void;
  setExternal(
    fixture: ComponentFixture<THost>,
    external: string | null,
    externalActions: LogExternalAction[]
  ): void;
}

interface PointerPlace {
  readonly element: Element;
  readonly point: ChartPoint;
}

/** A point outside the chart, where no marks component finds a mark by distance. */
const OUTSIDE: ChartPoint = { x: -1, y: -1 };

export function getChartSvg(fixture: ComponentFixture<unknown>): SVGSVGElement {
  return getDefined<SVGSVGElement>(
    fixture.nativeElement.querySelector('svg.vic-chart-svg')
  );
}

/**
 * Dispatches a pointer event on an element of a chart.
 *
 * @param point The position of the pointer in chart coordinates.
 */
export function dispatchAt(
  type: 'click' | 'pointermove',
  element: Element,
  point: ChartPoint
): void {
  const svg = getDefined(element.closest<SVGSVGElement>('svg.vic-chart-svg'));
  const { x, y } = new DOMPoint(point.x, point.y).matrixTransform(
    getDefined(svg.getScreenCTM())
  );
  element.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y })
  );
}

export function getInteractionService(
  fixture: ComponentFixture<unknown>
): ChartInteractionService {
  return fixture.debugElement
    .query(By.css('vic-xy-chart, vic-map-chart'))
    .injector.get(ChartInteractionService);
}

/**
 * Returns the record of row 2 from the group of the record of another row, or from its own group
 *  if no other row shares its position.
 */
function getFromGroup(marks: TestedMarks): MarkRecord | undefined {
  return [0, 1, 3, 4, 5, 2]
    .map((index) =>
      marks.markRecordFor(index)?.group.find((record) => record.index === 2)
    )
    .find((record) => !!record);
}

/** Adds the cases that are the same for every marks component that provides mark records. */
export function describeInteractiveMarks<THost extends ListenedMarksHost>(
  harness: InteractiveMarksHarness<THost>
): void {
  function getMarksComponents(fixture: ComponentFixture<THost>): TestedMarks[] {
    return fixture.debugElement
      .queryAll(By.directive(harness.marksType))
      .map((element) => element.componentInstance);
  }

  /** Finds the place in the DOM, so that no method of the marks component is called. */
  function getPlace(
    fixture: ComponentFixture<THost>,
    marksIndex: number,
    index: number
  ): PointerPlace {
    const { nativeElement } = fixture.debugElement.queryAll(
      By.directive(harness.marksType)
    )[marksIndex];
    return {
      element: getDefined(harness.getElement(nativeElement, index)),
      point: harness.getPoint?.(nativeElement, index) ?? OUTSIDE,
    };
  }

  /** Moves the pointer to a place, and lets what follows the pointer run. */
  function moveTo(fixture: ComponentFixture<THost>, place: PointerPlace): void {
    dispatchAt('pointermove', place.element, place.point);
    fixture.detectChanges();
  }

  /** Moves the pointer to a mark of the first marks component. */
  function moveToFirst(fixture: ComponentFixture<THost>, index: number): void {
    moveTo(fixture, getPlace(fixture, 0, index));
  }

  /** Moves the pointer to a place in the chart where no marks component draws. */
  function moveToNothing(fixture: ComponentFixture<THost>): void {
    moveTo(fixture, { element: getChartSvg(fixture), point: OUTSIDE });
  }

  describe('outputs', () => {
    it('emit nothing until a mark is hovered or pinned', () => {
      const fixture = harness.renderListened();
      moveToNothing(fixture);
      expect(fixture.componentInstance.hoveredMarks).toEqual([]);
      expect(fixture.componentInstance.pinnedMarks).toEqual([]);
    });

    it('emit when another mark is hovered', () => {
      const fixture = harness.renderListened();
      const { hoveredMarks, pinnedMarks } = fixture.componentInstance;
      moveToFirst(fixture, 0);
      moveToFirst(fixture, 0);
      moveToFirst(fixture, 2);
      moveToNothing(fixture);
      expect(hoveredMarks.map((record) => record?.index)).toEqual([
        0,
        2,
        undefined,
      ]);
      expect(hoveredMarks[2]).toBeNull();
      expect(pinnedMarks).toEqual([]);
    });

    it('emit when a mark is pinned and unpinned', () => {
      const fixture = harness.renderListened();
      const { pinnedMarks } = fixture.componentInstance;
      const service = getInteractionService(fixture);
      moveToFirst(fixture, 2);
      service.pin(getDefined(service.hoveredMark()));
      fixture.detectChanges();
      service.unpin();
      fixture.detectChanges();
      expect(pinnedMarks.map((record) => record?.index)).toEqual([
        2,
        undefined,
      ]);
    });

    it('emit only for the marks of the marks component itself', () => {
      // The marks share a config, so only their identity tells them apart.
      const fixture = harness.renderTwo();
      const seen: string[] = [];
      getMarksComponents(fixture).forEach((marks, i) => {
        marks.hoveredMarkChange.subscribe((record) =>
          seen.push(`${i} hovered ${record?.index}`)
        );
        marks.pinnedMarkChange.subscribe((record) =>
          seen.push(`${i} pinned ${record?.index}`)
        );
      });
      fixture.detectChanges();
      const service = getInteractionService(fixture);
      moveToFirst(fixture, 0);
      service.pin(getDefined(service.hoveredMark()));
      moveTo(fixture, getPlace(fixture, 1, 0));
      expect(seen.sort()).toEqual([
        '0 hovered 0',
        '0 hovered undefined',
        '0 pinned 0',
        '1 hovered 0',
      ]);
    });

    it('emit a new record when the hovered mark is drawn again', () => {
      const fixture = harness.renderListened();
      const { hoveredMarks } = fixture.componentInstance;
      moveToFirst(fixture, 0);
      harness.redraw(fixture);
      expect(hoveredMarks.map((record) => record?.index)).toEqual([0, 0]);
      expect(hoveredMarks[1]?.config).toBe(
        getMarksComponents(fixture)[0].config
      );
      expect(hoveredMarks[1]?.config).not.toBe(hoveredMarks[0]?.config);
    });
  });

  describe('actions', () => {
    let action: LogAction;
    let fixture: ComponentFixture<THost>;
    let service: ChartInteractionService;

    beforeEach(() => {
      action = new LogAction();
      fixture = harness.renderTwo();
      harness.setActions(fixture, [action]);
      fixture.detectChanges();
      service = getInteractionService(fixture);
    });

    /** Moves the pointer to a mark of the marks component that has actions. */
    function moveToOwn(index: number): void {
      moveTo(fixture, getPlace(fixture, 1, index));
    }

    it('follow the hovered mark', () => {
      moveToNothing(fixture);
      expect(action.takeLog()).toEqual([]);
      moveToOwn(0);
      moveToOwn(0);
      expect(action.takeLog()).toEqual(['apply 0 hovered']);
      moveToOwn(2);
      expect(action.takeLog()).toEqual(['remove', 'apply 2 hovered']);
      moveToNothing(fixture);
      expect(action.takeLog()).toEqual(['remove']);
    });

    it('get the mark record and the marks component', () => {
      const apply = spyOn(action, 'apply');
      const remove = spyOn(action, 'remove');
      const marks = getMarksComponents(fixture)[1];
      moveToOwn(0);
      const hoveredMark = getDefined(service.hoveredMark());
      expect(apply).toHaveBeenCalledOnceWith(hoveredMark, marks, 'hovered');
      moveToNothing(fixture);
      expect(remove.calls.allArgs()).toEqual([[marks] as unknown as []]);
    });

    it('follow the pinned mark while there is one', () => {
      moveToOwn(0);
      service.pin(getDefined(service.hoveredMark()));
      fixture.detectChanges();
      moveToOwn(2);
      expect(action.takeLog()).toEqual([
        'apply 0 hovered',
        'remove',
        'apply 0 pinned',
      ]);
      service.unpin();
      fixture.detectChanges();
      expect(action.takeLog()).toEqual(['remove', 'apply 2 hovered']);
    });

    it('do not follow the marks of another marks component', () => {
      moveToFirst(fixture, 0);
      expect(service.hoveredMark()?.index).toBe(0);
      expect(action.takeLog()).toEqual([]);
      moveToOwn(0);
      moveToFirst(fixture, 0);
      expect(action.takeLog()).toEqual(['apply 0 hovered', 'remove']);
    });

    it('are applied again after a draw', () => {
      moveToOwn(0);
      action.takeLog();
      harness.redraw(fixture);
      expect(action.takeLog()).toEqual(['remove', 'apply 0 hovered']);
    });

    it('are removed when the list of actions changes', () => {
      const other = new LogAction();
      moveToOwn(0);
      action.takeLog();
      harness.setActions(fixture, [other]);
      fixture.detectChanges();
      expect(action.takeLog()).toEqual(['remove']);
      expect(other.takeLog()).toEqual(['apply 0 hovered']);
    });

    it('are removed when the marks component is destroyed', () => {
      moveToOwn(0);
      action.takeLog();
      harness.removeMarks(fixture);
      expect(action.takeLog()).toEqual(['remove']);
      expect(service.hoveredMark()).toBeNull();
    });
  });

  describe('external actions', () => {
    let action: LogExternalAction;
    let actions: LogExternalAction[];
    let fixture: ComponentFixture<THost>;

    beforeEach(() => {
      action = new LogExternalAction();
      actions = [action];
      fixture = harness.renderTwo();
      setExternal(null);
    });

    function setExternal(external: string | null): void {
      harness.setExternal(fixture, external, actions);
      fixture.detectChanges();
    }

    it('follow the external value', () => {
      expect(action.takeLog()).toEqual([]);
      setExternal('a');
      setExternal('a');
      expect(action.takeLog()).toEqual(['apply external a']);
      setExternal('b');
      expect(action.takeLog()).toEqual(['remove external', 'apply external b']);
      setExternal(null);
      expect(action.takeLog()).toEqual(['remove external']);
    });

    it('get the value and the marks component', () => {
      const apply = spyOn(action, 'apply');
      const remove = spyOn(action, 'remove');
      const marks = getMarksComponents(fixture)[1];
      setExternal('a');
      expect(apply.calls.allArgs()).toEqual([
        ['a', marks] as unknown as [string],
      ]);
      setExternal(null);
      expect(remove.calls.allArgs()).toEqual([[marks] as unknown as []]);
    });

    it('are applied again after a draw', () => {
      setExternal('a');
      action.takeLog();
      harness.redraw(fixture);
      expect(action.takeLog()).toEqual(['remove external', 'apply external a']);
    });

    it('wait for the first draw', () => {
      harness.removeMarks(fixture);
      setExternal('a');
      expect(action.takeLog()).toEqual([]);
      harness.redraw(fixture);
      expect(action.takeLog()).toEqual(['apply external a']);
    });

    it('are removed when the list of external actions changes', () => {
      const other = new LogExternalAction();
      setExternal('a');
      action.takeLog();
      harness.setExternal(fixture, 'a', [other]);
      fixture.detectChanges();
      expect(action.takeLog()).toEqual(['remove external']);
      expect(other.takeLog()).toEqual(['apply external a']);
    });

    it('are removed when the marks component is destroyed', () => {
      setExternal('a');
      action.takeLog();
      harness.removeMarks(fixture);
      expect(action.takeLog()).toEqual(['remove external']);
    });

    it('are applied before the actions and removed after them', () => {
      const logAction = new LogAction();
      action = new LogExternalAction(logAction.log);
      actions = [action];
      harness.setActions(fixture, [logAction]);
      setExternal('a');
      moveTo(fixture, getPlace(fixture, 1, 0));
      expect(action.takeLog()).toEqual([
        'apply external a',
        'remove external',
        'apply external a',
        'apply 0 hovered',
      ]);
      setExternal('b');
      expect(action.takeLog()).toEqual([
        'remove',
        'remove external',
        'apply external b',
        'apply 0 hovered',
      ]);
      moveToNothing(fixture);
      expect(action.takeLog()).toEqual([
        'remove',
        'remove external',
        'apply external b',
      ]);
    });
  });

  describe('laziness', () => {
    it('asks the marks nothing while nothing reads the hovered mark', () => {
      const fixture = harness.renderTwo();
      harness.setExternal(fixture, 'a', [new LogExternalAction()]);
      const calls = getMarksComponents(fixture).flatMap((marks) => [
        spyOn(marks, 'markRecordAt').and.callThrough(),
        spyOn(marks, 'markRecordFor').and.callThrough(),
      ]);
      moveToFirst(fixture, 0);
      harness.redraw(fixture);
      const { element, point } = getPlace(fixture, 0, 0);
      dispatchAt('click', element, point);
      fixture.detectChanges();
      calls.forEach((spy) => expect(spy).not.toHaveBeenCalled());
      getInteractionService(fixture).hoveredMark();
      expect(calls.some((spy) => spy.calls.any())).toBeTrue();
    });

    it('stops asking when the last listener unsubscribes', () => {
      const fixture = harness.renderTwo();
      const [marks] = getMarksComponents(fixture);
      const markRecordAt = spyOn(marks, 'markRecordAt').and.callThrough();
      const subscription = marks.hoveredMarkChange.subscribe(() => undefined);
      moveToFirst(fixture, 0);
      expect(markRecordAt).toHaveBeenCalled();
      markRecordAt.calls.reset();
      subscription.unsubscribe();
      moveToFirst(fixture, 2);
      expect(markRecordAt).not.toHaveBeenCalled();
    });
  });

  // The two ways to get a record that the service has not reported.
  (
    [
      ['markRecordFor', (marks) => marks.markRecordFor(2)],
      ['the group of another record', getFromGroup],
    ] as [string, (marks: TestedMarks) => MarkRecord | null | undefined][]
  ).forEach(([source, getRecord]) => {
    describe(`pinning a record from ${source}`, () => {
      it('emits it from the output, and null when it is unpinned', () => {
        const fixture = harness.renderListened();
        const { pinnedMarks } = fixture.componentInstance;
        const service = getInteractionService(fixture);
        const record = getDefined(getRecord(getMarksComponents(fixture)[0]));
        service.pin(record);
        fixture.detectChanges();
        service.unpin();
        fixture.detectChanges();
        expect(pinnedMarks).toEqual([record, null]);
        expect(pinnedMarks[0]).toBe(record);
      });

      it('applies the actions of its own marks component until it is unpinned', () => {
        const fixture = harness.renderTwo();
        const action = new LogAction();
        harness.setActions(fixture, [action]);
        fixture.detectChanges();
        const service = getInteractionService(fixture);
        const [first, second] = getMarksComponents(fixture);
        service.pin(getDefined(getRecord(first)));
        fixture.detectChanges();
        expect(action.takeLog()).toEqual([]);
        service.pin(getDefined(getRecord(second)));
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['apply 2 pinned']);
        moveTo(fixture, getPlace(fixture, 1, 0));
        expect(action.takeLog()).toEqual([]);
        service.unpin();
        fixture.detectChanges();
        expect(action.takeLog()).toEqual(['remove', 'apply 0 hovered']);
      });

      it('keeps it pinned, with a current record, when it is drawn again', () => {
        const fixture = harness.renderListened();
        const service = getInteractionService(fixture);
        const [marks] = getMarksComponents(fixture);
        const before = getDefined(getRecord(marks));
        service.pin(before);
        harness.redraw(fixture, true);
        const after = getDefined(service.pinnedMark());
        expect(after.index).toBe(2);
        expect(after.datum).toBe(before.datum);
        expect(after.config).toBe(marks.config);
        expect(after.config).not.toBe(before.config);
        expect(after.bounds).toEqual(getDefined(marks.markRecordFor(2)).bounds);
      });

      it('unpins it when its marks component is destroyed', () => {
        const fixture = harness.renderListened();
        const service = getInteractionService(fixture);
        service.pin(getDefined(getRecord(getMarksComponents(fixture)[0])));
        harness.removeMarks(fixture);
        expect(service.pinnedMark()).toBeNull();
      });
    });
  });

  it('stops reporting when the marks component is destroyed', () => {
    const fixture = harness.renderListened();
    const service = getInteractionService(fixture);
    moveToFirst(fixture, 0);
    service.pin(getDefined(service.hoveredMark()));
    harness.removeMarks(fixture);
    expect(service.hoveredMark()).toBeNull();
    expect(service.pinnedMark()).toBeNull();
  });

  it('keeps a mark pinned when it is drawn elsewhere', () => {
    const fixture = harness.renderListened();
    const service = getInteractionService(fixture);
    moveToFirst(fixture, 0);
    const before = getDefined(service.hoveredMark());
    service.pin(before);
    harness.redraw(fixture, true);
    const after = getDefined(service.pinnedMark());
    expect(after.index).toBe(0);
    expect(after.datum).toBe(before.datum);
    expect(after.bounds).not.toEqual(before.bounds);
  });
}
