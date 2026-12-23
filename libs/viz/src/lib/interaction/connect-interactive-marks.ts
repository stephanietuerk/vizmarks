import {
  DestroyRef,
  ElementRef,
  Injector,
  Signal,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ChartInteractionService } from './chart-interaction.service';
import { ExternalAction } from './external-action';
import { MarkAction } from './mark-action';
import { InteractiveMarks } from './interactive-marks';
import { MarkRecord } from './mark-record';

/** The inputs of a marks component that change how it looks without a new config. */
export interface MarksActionInputs<
  TMarkRecord extends MarkRecord,
  TMarks,
  TExternal,
> {
  readonly actions: Signal<readonly MarkAction<TMarkRecord, TMarks>[]>;
  readonly external: Signal<TExternal | null | undefined>;
  readonly externalActions: Signal<
    readonly ExternalAction<TExternal, TMarks>[]
  >;
}

/** What a marks component needs from its chart's interaction service. */
export interface MarksConnection<TMarkRecord extends MarkRecord> {
  /** The source of the component's `hoveredMarkChange` output. */
  readonly hoveredMarkChange$: Observable<TMarkRecord | null>;
  /** The source of the component's `pinnedMarkChange` output. */
  readonly pinnedMarkChange$: Observable<TMarkRecord | null>;
  /** Reports that the component has drawn. The component calls it at the end of each draw. */
  marksDrawn(): void;
}

/**
 * Connects a marks component to its chart's `ChartInteractionService`: registers the component
 *  until it is destroyed, runs its actions and external actions, and gives it the sources of its
 *  outputs. Must be called in the component's injection context.
 *
 * The component is asked for its mark records only if it has actions, if something listens to one
 *  of its outputs, or if something else reads the service.
 */
export function connectInteractiveMarks<
  TMarkRecord extends MarkRecord,
  TMarks extends InteractiveMarks<TMarkRecord>,
  TExternal,
>(
  marks: TMarks,
  inputs: MarksActionInputs<TMarkRecord, TMarks, TExternal>
): MarksConnection<TMarkRecord> {
  const service = inject(ChartInteractionService);
  const injector = inject(Injector);
  const element = inject<ElementRef<Element>>(ElementRef).nativeElement;

  inject(DestroyRef).onDestroy(service.register(marks, element));

  /** Narrows a signal of the service to the marks of this component. */
  const getOwn = (source: Signal<MarkRecord | null>) =>
    computed(() => {
      const markRecord = source();
      return markRecord && service.isFrom(marks, markRecord)
        ? (markRecord as TMarkRecord)
        : null;
    });

  const drawCount = signal(0);
  runActions(
    marks,
    inputs,
    getOwn(service.activeMark),
    service.pinnedMark,
    drawCount
  );

  return {
    hoveredMarkChange$: getChanges(getOwn(service.hoveredMark), injector),
    pinnedMarkChange$: getChanges(getOwn(service.pinnedMark), injector),
    marksDrawn: () => {
      drawCount.update((count) => count + 1);
      service.marksDrawn(marks);
    },
  };
}

/**
 * Runs both kinds of actions in one effect, because either can undo a style that the other has
 *  set. A change of either removes what is applied, the last applied first, and then applies
 *  the external actions and after them the actions.
 */
function runActions<TMarkRecord extends MarkRecord, TMarks, TExternal>(
  marks: TMarks,
  inputs: MarksActionInputs<TMarkRecord, TMarks, TExternal>,
  activeMark: Signal<TMarkRecord | null>,
  pinnedMark: Signal<MarkRecord | null>,
  drawCount: Signal<number>
): void {
  effect((onCleanup) => {
    const applied: { remove(marks: TMarks): void }[] = [];
    // Runs before the effect runs again, and when the marks component is destroyed.
    onCleanup(() =>
      untracked(() =>
        applied.reverse().forEach((action) => action.remove(marks))
      )
    );

    const externalActions = inputs.externalActions();
    const external = inputs.external();
    // There is nothing to select before the first draw.
    if (
      externalActions.length &&
      external !== null &&
      external !== undefined &&
      drawCount()
    ) {
      untracked(() =>
        externalActions.forEach((action) => {
          applied.push(action);
          action.apply(external, marks);
        })
      );
    }

    const actions = inputs.actions();
    // Reading `activeMark` makes the service ask the marks, so it is not read without actions.
    const markRecord = actions.length ? activeMark() : null;
    if (markRecord) {
      const state = pinnedMark() ? 'pinned' : 'hovered';
      untracked(() =>
        actions.forEach((action) => {
          applied.push(action);
          action.apply(markRecord, marks, state);
        })
      );
    }
  });
}

/**
 * Emits each change of a signal that starts at null. Reads the signal only while something is
 *  subscribed, which `output()` cannot do because it does not tell whether it has listeners.
 */
function getChanges<T>(
  source: Signal<T | null>,
  injector: Injector
): Observable<T | null> {
  return new Observable((subscriber) => {
    let last: T | null = null;
    const ref = untracked(() =>
      effect(
        () => {
          const current = source();
          if (current === last) return;
          last = current;
          untracked(() => subscriber.next(current));
        },
        { injector }
      )
    );
    return () => ref.destroy();
  });
}
