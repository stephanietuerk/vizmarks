import { OutputRef, Type } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import {
  InteractionAction,
  InteractionState,
} from '../interaction/interaction-action';
import { InteractiveMark } from '../interaction/interactive-mark';
import { MarkInteraction } from '../interaction/mark-interaction';
import { getDefined } from './get-defined';

/** Logs its calls as text. */
export class LogAction implements InteractionAction<MarkInteraction, unknown> {
  readonly log: string[] = [];

  apply(
    interaction: MarkInteraction,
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

/** A component whose chart has one mark, with outputs that add to these lists. */
export interface ListenedMarkHost {
  readonly hovered: readonly (MarkInteraction | null)[];
  readonly pinned: readonly (MarkInteraction | null)[];
}

export type TestedMark = InteractiveMark & {
  readonly config: unknown;
  readonly hoveredChange: OutputRef<MarkInteraction | null>;
  readonly pinnedChange: OutputRef<MarkInteraction | null>;
};

/** What the shared cases need to know of a mark. The mark must draw the rows 0 and 2. */
export interface InteractiveMarkHarness<THost extends ListenedMarkHost> {
  readonly markType: Type<TestedMark>;
  /** Returns the element of a row within the element of a mark. */
  getElement(markElement: Element, index: number): Element | null;
  /** Gives the marks a new config with the same rows, which are drawn elsewhere if asked. */
  redraw(fixture: ComponentFixture<THost>, isElsewhere?: boolean): void;
  removeMarks(fixture: ComponentFixture<THost>): void;
  /** Draws one mark, with its outputs listened to. */
  renderListened(): ComponentFixture<THost>;
  /**
   * Draws two marks that share a config, with no output that is listened to. The actions
   *  belong to the second.
   */
  renderTwo(): ComponentFixture<THost>;
  setActions(fixture: ComponentFixture<THost>, actions: LogAction[]): void;
}

export function getInteractionService(
  fixture: ComponentFixture<unknown>
): ChartInteractionService {
  return fixture.debugElement
    .query(By.directive(XyChartComponent))
    .injector.get(ChartInteractionService);
}

/** Adds the cases that are the same for every mark that reports interactions. */
export function describeInteractiveMark<THost extends ListenedMarkHost>(
  harness: InteractiveMarkHarness<THost>
): void {
  function getMarks(fixture: ComponentFixture<THost>): TestedMark[] {
    return fixture.debugElement
      .queryAll(By.directive(harness.markType))
      .map((element) => element.componentInstance);
  }

  /** Finds the element in the DOM, so that no method of the mark is called. */
  function getElement(
    fixture: ComponentFixture<THost>,
    markIndex: number,
    index: number
  ): Element {
    const mark = fixture.debugElement.queryAll(By.directive(harness.markType))[
      markIndex
    ];
    return getDefined(harness.getElement(mark.nativeElement, index));
  }

  /** Moves the pointer to an element, and lets what follows the pointer run. */
  function moveTo(fixture: ComponentFixture<THost>, element: Element): void {
    element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    fixture.detectChanges();
  }

  /** Moves the pointer to a datum of the first mark. */
  function moveToFirst(fixture: ComponentFixture<THost>, index: number): void {
    moveTo(fixture, getElement(fixture, 0, index));
  }

  /** Moves the pointer to a place in the chart where no mark draws. */
  function moveToNothing(fixture: ComponentFixture<THost>): void {
    moveTo(
      fixture,
      getDefined<Element>(
        fixture.nativeElement.querySelector('svg.vic-chart-svg')
      )
    );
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

    it('emit only for the interactions of the mark itself', () => {
      // The marks share a config, so only their identity tells them apart.
      const fixture = harness.renderTwo();
      const seen: string[] = [];
      getMarks(fixture).forEach((mark, i) => {
        mark.hoveredChange.subscribe((datum) =>
          seen.push(`${i} hovered ${datum?.index}`)
        );
        mark.pinnedChange.subscribe((datum) =>
          seen.push(`${i} pinned ${datum?.index}`)
        );
      });
      fixture.detectChanges();
      const service = getInteractionService(fixture);
      moveToFirst(fixture, 0);
      service.pin(getDefined(service.hovered()));
      moveTo(fixture, getElement(fixture, 1, 0));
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
      expect(hovered[1]?.config).toBe(getMarks(fixture)[0].config);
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

    /** Moves the pointer to a datum of the mark that has actions. */
    function moveToOwn(index: number): void {
      moveTo(fixture, getElement(fixture, 1, index));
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

    it('get the interaction and the mark', () => {
      const apply = spyOn(action, 'apply');
      const remove = spyOn(action, 'remove');
      const mark = getMarks(fixture)[1];
      moveToOwn(0);
      const hovered = getDefined(service.hovered());
      expect(apply).toHaveBeenCalledOnceWith(hovered, mark, 'hovered');
      moveToNothing(fixture);
      expect(remove.calls.allArgs()).toEqual([[mark] as unknown as []]);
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

    it('do not follow the data of another mark', () => {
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

    it('are removed when the mark is destroyed', () => {
      moveToOwn(0);
      action.takeLog();
      harness.removeMarks(fixture);
      expect(action.takeLog()).toEqual(['remove']);
      expect(service.hovered()).toBeNull();
    });
  });

  describe('laziness', () => {
    it('asks the marks nothing while nothing reads the interactions', () => {
      const fixture = harness.renderTwo();
      const calls = getMarks(fixture).flatMap((mark) => [
        spyOn(mark, 'interactionAt').and.callThrough(),
        spyOn(mark, 'interactionFor').and.callThrough(),
      ]);
      moveToFirst(fixture, 0);
      harness.redraw(fixture);
      getElement(fixture, 0, 0).dispatchEvent(
        new MouseEvent('click', { bubbles: true })
      );
      fixture.detectChanges();
      calls.forEach((spy) => expect(spy).not.toHaveBeenCalled());
      getInteractionService(fixture).hovered();
      expect(calls.some((spy) => spy.calls.any())).toBeTrue();
    });

    it('stops asking when the last listener unsubscribes', () => {
      const fixture = harness.renderTwo();
      const [mark] = getMarks(fixture);
      const interactionAt = spyOn(mark, 'interactionAt').and.callThrough();
      const subscription = mark.hoveredChange.subscribe(() => undefined);
      moveToFirst(fixture, 0);
      expect(interactionAt).toHaveBeenCalled();
      interactionAt.calls.reset();
      subscription.unsubscribe();
      moveToFirst(fixture, 2);
      expect(interactionAt).not.toHaveBeenCalled();
    });
  });

  it('stops reporting when the mark is destroyed', () => {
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
