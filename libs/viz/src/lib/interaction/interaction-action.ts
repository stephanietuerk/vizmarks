import { MarksInteraction } from './marks-interaction';

/** Why an interaction is active: the pointer is on its datum, or a consumer has pinned it. */
export type InteractionState = 'hovered' | 'pinned';

/**
 * Something that a hover or a pin does to the marks that are drawn, for example, a change of
 *  style. Given to a marks component in its `actions` input.
 *
 * An action follows the active interaction of its marks component, which is the pinned one
 *  if there is one and otherwise the hovered one.
 */
export interface InteractionAction<
  TInteraction extends MarksInteraction,
  TMarks,
> {
  /**
   * Runs when a datum of the marks component becomes active, when the component draws while one
   *  is active, when the state changes, and when the component's `external` value changes while
   *  one is active. If the action has already been applied, `remove` runs first.
   *
   * @param marks The marks component, for its selections and its config.
   */
  apply(
    interaction: TInteraction,
    marks: TMarks,
    state: InteractionState
  ): void;

  /**
   * Undoes `apply`. Runs before the action is applied again, when no datum of the marks
   *  component is active, and when the component is destroyed.
   */
  remove(marks: TMarks): void;
}
