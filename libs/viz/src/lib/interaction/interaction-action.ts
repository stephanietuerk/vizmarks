import { MarkInteraction } from './mark-interaction';

/** Why an interaction is active: the pointer is on its datum, or a consumer has pinned it. */
export type InteractionState = 'hovered' | 'pinned';

/**
 * Something that a hover or a pin does to the marks that are drawn, for example, a change of
 *  style. Given to a mark in its `actions` input.
 *
 * An action follows the active interaction of its mark, which is the pinned one if there is
 *  one and otherwise the hovered one.
 */
export interface InteractionAction<
  TInteraction extends MarkInteraction,
  TMarks,
> {
  /**
   * Runs when a datum of the mark becomes active, when the mark draws while one is active,
   *  when the state changes, and when the mark's `external` value changes while one is active.
   *  If the action has already been applied, `remove` runs first.
   *
   * @param marks The mark component, for its selections and its config.
   */
  apply(
    interaction: TInteraction,
    marks: TMarks,
    state: InteractionState
  ): void;

  /**
   * Undoes `apply`. Runs before the action is applied again, when no datum of the mark is
   *  active, and when the mark is destroyed.
   */
  remove(marks: TMarks): void;
}
