import { OutputRef, Type } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ExternalAction } from '../interaction/external-action';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import {
  InteractionAction,
  InteractionState,
} from '../interaction/interaction-action';
import { InteractiveMarks } from '../interaction/interactive-marks';
import { ChartPoint, MarksInteraction } from '../interaction/marks-interaction';
import { getDefined } from './get-defined';

/** Logs its calls as text. */
export class LogAction implements InteractionAction<MarksInteraction, unknown> {
  readonly log: string[] = [];

  apply(
    interaction: MarksInteraction,
    _: unknown,
    state: InteractionState
  ): void {
    this.log.push(`apply ${interaction.index} ${state}`);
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
  readonly hovered: readonly (MarksInteraction | null)[];
  readonly pinned: readonly (MarksInteraction | null)[];
}

export type TestedMarks = InteractiveMarks & {
  readonly config: unknown;
  readonly hoveredChange: OutputRef<MarksInteraction | null>;
  readonly pinnedChange: OutputRef<MarksInteraction | null>;
};

/** What the shared cases need to know of a marks component, which must draw the rows 0 and 2. */
export interface InteractiveMarksHarness<THost extends ListenedMarksHost> {
  readonly marksType: Type<TestedMarks>;
  /**
   * Returns the element that the pointer is on when it is at a row of the marks. For a marks
   *  component that finds its data by distance, this can be any element in the chart.
   */
  getElement(marksElement: Element, index: number): Element | null;
  /**
   * Returns the point where the pointer is when it is at a row of the marks. Only for marks
   *  components that find their data by distance. Must not call a method of the component.
   */
  getPoint?(marksElement: Element, index: number): ChartPoint;
  /** Gives the marks a new config with the same rows, which are drawn elsewhere if asked. */
  redraw(fixture: ComponentFixture<THost>, isElsewhere?: boolean): void;
  removeMarks(fixture: ComponentFixture<THost>): void;
  /** Draws one marks component, with its outputs listened to. */
  renderListened(): ComponentFixture<THost>;
  /**
   * Draws two marks that share a config, with no output that is listened to. The actions
   *  and external actions belong to the second. Marks that find their data by distance have configs that draw the
   *  same rows apart from each other, because a shared config puts both at the same distance.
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

/** A point outside the chart, where no marks component finds a datum by distance. */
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

/** Adds the cases that are the same for every marks component that reports interactions. */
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

  /** Moves the pointer to a datum of the first marks component. */
  function moveToFirst(fixture: ComponentFixture<THost>, index: number): void {
    moveTo(fixture, getPlace(fixture, 0, index));
  }

  /** Moves the pointer to a place in the chart where no marks component draws. */
  function moveToNothing(fixture: ComponentFixture<THost>): void {
    moveTo(fixture, { element: getChartSvg(fixture), point: OUTSIDE });
  }

  describe('outputs', () => {
    it('emit nothing until something is hovered or pinned', () => {
      const fixture = harness.renderListened();
      moveToNothing(fixture);
      expect(fixture.componentInstance.hovered).toEqual([]);
      expect(fixture.componentInstance.pinned).toEqual([]);
    });

    it('emit when the hovered datum changes', () => {
      const fixture = harness.renderListened();
      const { hovered, pinned } = fixture.componentInstance;
      moveToFirst(fixture, 0);
      moveToFirst(fixture, 0);
      moveToFirst(fixture, 2);
      moveToNothing(fixture);
      expect(hovered.map((datum) => datum?.index)).toEqual([0, 2, undefined]);
      expect(hovered[2]).toBeNull();
      expect(pinned).toEqual([]);
    });

    it('emit when a datum is pinned and unpinned', () => {
      const fixture = harness.renderListened();
      const { pinned } = fixture.componentInstance;
      const service = getInteractionService(fixture);
      moveToFirst(fixture, 2);
      service.pin(getDefined(service.hovered()));
      fixture.detectChanges();
      service.unpin();
      fixture.detectChanges();
      expect(pinned.map((datum) => datum?.index)).toEqual([2, undefined]);
    });

    it('emit only for the interactions of the marks component itself', () => {
      // The marks share a config, so only their identity tells them apart.
      const fixture = harness.renderTwo();
      const seen: string[] = [];
      getMarksComponents(fixture).forEach((marks, i) => {
        marks.hoveredChange.subscribe((datum) =>
          seen.push(`${i} hovered ${datum?.index}`)
        );
        marks.pinnedChange.subscribe((datum) =>
          seen.push(`${i} pinned ${datum?.index}`)
        );
      });
      fixture.detectChanges();
      const service = getInteractionService(fixture);
      moveToFirst(fixture, 0);
      service.pin(getDefined(service.hovered()));
      moveTo(fixture, getPlace(fixture, 1, 0));
      expect(seen.sort()).toEqual([
        '0 hovered 0',
        '0 hovered undefined',
        '0 pinned 0',
        '1 hovered 0',
      ]);
    });

    it('emit a new interaction when the hovered datum is drawn again', () => {
      const fixture = harness.renderListened();
      const { hovered } = fixture.componentInstance;
      moveToFirst(fixture, 0);
      harness.redraw(fixture);
      expect(hovered.map((datum) => datum?.index)).toEqual([0, 0]);
      expect(hovered[1]?.config).toBe(getMarksComponents(fixture)[0].config);
      expect(hovered[1]?.config).not.toBe(hovered[0]?.config);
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

    /** Moves the pointer to a datum of the marks component that has actions. */
    function moveToOwn(index: number): void {
      moveTo(fixture, getPlace(fixture, 1, index));
    }

    it('follow the hovered datum', () => {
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

    it('get the interaction and the marks component', () => {
      const apply = spyOn(action, 'apply');
      const remove = spyOn(action, 'remove');
      const marks = getMarksComponents(fixture)[1];
      moveToOwn(0);
      const hovered = getDefined(service.hovered());
      expect(apply).toHaveBeenCalledOnceWith(hovered, marks, 'hovered');
      moveToNothing(fixture);
      expect(remove.calls.allArgs()).toEqual([[marks] as unknown as []]);
    });

    it('follow the pinned datum while there is one', () => {
      moveToOwn(0);
      service.pin(getDefined(service.hovered()));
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

    it('do not follow the data of another marks component', () => {
      moveToFirst(fixture, 0);
      expect(service.hovered()?.index).toBe(0);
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
      expect(service.hovered()).toBeNull();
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
      const interactionAction = new LogAction();
      action = new LogExternalAction(interactionAction.log);
      actions = [action];
      harness.setActions(fixture, [interactionAction]);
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
    it('asks the marks nothing while nothing reads the interactions', () => {
      const fixture = harness.renderTwo();
      harness.setExternal(fixture, 'a', [new LogExternalAction()]);
      const calls = getMarksComponents(fixture).flatMap((marks) => [
        spyOn(marks, 'interactionAt').and.callThrough(),
        spyOn(marks, 'interactionFor').and.callThrough(),
      ]);
      moveToFirst(fixture, 0);
      harness.redraw(fixture);
      const { element, point } = getPlace(fixture, 0, 0);
      dispatchAt('click', element, point);
      fixture.detectChanges();
      calls.forEach((spy) => expect(spy).not.toHaveBeenCalled());
      getInteractionService(fixture).hovered();
      expect(calls.some((spy) => spy.calls.any())).toBeTrue();
    });

    it('stops asking when the last listener unsubscribes', () => {
      const fixture = harness.renderTwo();
      const [marks] = getMarksComponents(fixture);
      const interactionAt = spyOn(marks, 'interactionAt').and.callThrough();
      const subscription = marks.hoveredChange.subscribe(() => undefined);
      moveToFirst(fixture, 0);
      expect(interactionAt).toHaveBeenCalled();
      interactionAt.calls.reset();
      subscription.unsubscribe();
      moveToFirst(fixture, 2);
      expect(interactionAt).not.toHaveBeenCalled();
    });
  });

  it('stops reporting when the marks component is destroyed', () => {
    const fixture = harness.renderListened();
    const service = getInteractionService(fixture);
    moveToFirst(fixture, 0);
    service.pin(getDefined(service.hovered()));
    harness.removeMarks(fixture);
    expect(service.hovered()).toBeNull();
    expect(service.pinned()).toBeNull();
  });

  it('keeps a datum pinned when it is drawn elsewhere', () => {
    const fixture = harness.renderListened();
    const service = getInteractionService(fixture);
    moveToFirst(fixture, 0);
    const before = getDefined(service.hovered());
    service.pin(before);
    harness.redraw(fixture, true);
    const after = getDefined(service.pinned());
    expect(after.index).toBe(0);
    expect(after.datum).toBe(before.datum);
    expect(after.bounds).not.toEqual(before.bounds);
  });
}
