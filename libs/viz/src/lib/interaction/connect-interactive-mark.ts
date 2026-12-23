import {
  DestroyRef,
  ElementRef,
  Injector,
  Signal,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ChartInteractionService } from './chart-interaction.service';
import { InteractionAction } from './interaction-action';
import { InteractiveMark } from './interactive-mark';
import { MarkInteraction } from './mark-interaction';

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
 *  it is destroyed, runs its actions, and gives it the sources of its outputs. Must be called
 *  in the component's injection context.
 *
 * The mark is asked for its interactions only if it has actions, if something listens to one
 *  of its outputs, or if something else reads the service.
 */
export function connectInteractiveMark<
  TInteraction extends MarkInteraction,
  TMarks extends InteractiveMark<TInteraction>,
>(
  mark: TMarks,
  actions: Signal<readonly InteractionAction<TInteraction, TMarks>[]>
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

  runActions(mark, actions, getOwn(service.active), service.pinned);

  return {
    hoveredChange$: getChanges(getOwn(service.hovered), injector),
    pinnedChange$: getChanges(getOwn(service.pinned), injector),
    markDrawn: () => service.markDrawn(mark),
  };
}

function runActions<TInteraction extends MarkInteraction, TMarks>(
  mark: TMarks,
  actions: Signal<readonly InteractionAction<TInteraction, TMarks>[]>,
  active: Signal<TInteraction | null>,
  pinned: Signal<MarkInteraction | null>
): void {
  effect((onCleanup) => {
    const currentActions = actions();
    // Reading `active` makes the service ask the marks, so it is not read without actions.
    if (!currentActions.length) return;
    const interaction = active();
    if (!interaction) return;
    const state = pinned() ? 'pinned' : 'hovered';
    // Runs before the effect runs again, and when the mark is destroyed.
    onCleanup(() =>
      untracked(() => currentActions.forEach((action) => action.remove(mark)))
    );
    untracked(() =>
      currentActions.forEach((action) => action.apply(interaction, mark, state))
    );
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
