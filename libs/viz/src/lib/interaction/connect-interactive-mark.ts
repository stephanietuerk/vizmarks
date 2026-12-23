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
import { InteractionAction } from './interaction-action';
import { InteractiveMark } from './interactive-mark';
import { MarkInteraction } from './mark-interaction';

/** The inputs of a mark component that change how it looks without a new config. */
export interface MarkActionInputs<
  TInteraction extends MarkInteraction,
  TMarks,
  TExternal,
> {
  readonly actions: Signal<readonly InteractionAction<TInteraction, TMarks>[]>;
  readonly external: Signal<TExternal | null | undefined>;
  readonly externalActions: Signal<
    readonly ExternalAction<TExternal, TMarks>[]
  >;
}

/** What a mark component needs from its chart's interaction service. */
export interface MarkConnection<TInteraction extends MarkInteraction> {
  /** The source of the mark's `hoveredChange` output. */
  readonly hoveredChange$: Observable<TInteraction | null>;
  /** The source of the mark's `pinnedChange` output. */
  readonly pinnedChange$: Observable<TInteraction | null>;
  /** Reports that the mark has drawn. The mark calls it at the end of each draw. */
  markDrawn(): void;
}

/**
 * Connects a mark component to its chart's `ChartInteractionService`: registers the mark until
 *  it is destroyed, runs its actions and external actions, and gives it the sources of its outputs. Must be called
 *  in the component's injection context.
 *
 * The mark is asked for its interactions only if it has actions, if something listens to one
 *  of its outputs, or if something else reads the service.
 */
export function connectInteractiveMark<
  TInteraction extends MarkInteraction,
  TMarks extends InteractiveMark<TInteraction>,
  TExternal,
>(
  mark: TMarks,
  inputs: MarkActionInputs<TInteraction, TMarks, TExternal>
): MarkConnection<TInteraction> {
  const service = inject(ChartInteractionService);
  const injector = inject(Injector);
  const element = inject<ElementRef<Element>>(ElementRef).nativeElement;

  inject(DestroyRef).onDestroy(service.register(mark, element));

  /** Narrows a signal of the service to the interactions of this mark. */
  const getOwn = (source: Signal<MarkInteraction | null>) =>
    computed(() => {
      const interaction = source();
      return interaction && service.isFrom(mark, interaction)
        ? (interaction as TInteraction)
        : null;
    });

  const drawCount = signal(0);
  runActions(mark, inputs, getOwn(service.active), service.pinned, drawCount);

  return {
    hoveredChange$: getChanges(getOwn(service.hovered), injector),
    pinnedChange$: getChanges(getOwn(service.pinned), injector),
    markDrawn: () => {
      drawCount.update((count) => count + 1);
      service.markDrawn(mark);
    },
  };
}

/**
 * Runs both kinds of actions in one effect, because either can undo a style that the other has
 *  set. A change of either removes what is applied, the last applied first, and then applies
 *  the external actions and after them the actions.
 */
function runActions<TInteraction extends MarkInteraction, TMarks, TExternal>(
  mark: TMarks,
  inputs: MarkActionInputs<TInteraction, TMarks, TExternal>,
  active: Signal<TInteraction | null>,
  pinned: Signal<MarkInteraction | null>,
  drawCount: Signal<number>
): void {
  effect((onCleanup) => {
    const applied: { remove(marks: TMarks): void }[] = [];
    // Runs before the effect runs again, and when the mark is destroyed.
    onCleanup(() =>
      untracked(() =>
        applied.reverse().forEach((action) => action.remove(mark))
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
          action.apply(external, mark);
        })
      );
    }

    const actions = inputs.actions();
    // Reading `active` makes the service ask the marks, so it is not read without actions.
    const interaction = actions.length ? active() : null;
    if (interaction) {
      const state = pinned() ? 'pinned' : 'hovered';
      untracked(() =>
        actions.forEach((action) => {
          applied.push(action);
          action.apply(interaction, mark, state);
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
