import { MarkRecord } from './mark-record';

/** Why a mark is active: the pointer is on it, or a consumer has pinned it. */
export type ActiveMarkState = 'hovered' | 'pinned';

/**
 * Changes the marks that are drawn while one of them is active, for example, by fading the
 *  others. Given to a marks component in its `actions` input.
 *
 * An action follows the active mark of its marks component, which is the pinned mark if there is
 *  one, and otherwise the hovered mark.
 */
export interface MarkAction<TMarkRecord extends MarkRecord, TMarks> {
  /**
   * Runs when a mark of the marks component becomes active, when the component draws while one
   *  is active, when the state changes, and when the component's `external` value changes while
   *  one is active. If the action has already been applied, `remove` runs first.
   *
   * @param markRecord Describes the active mark.
   * @param marks The marks component, for its selections and its config.
   */
  apply(markRecord: TMarkRecord, marks: TMarks, state: ActiveMarkState): void;

  /**
   * Undoes `apply`. Runs before the action is applied again, when no mark of the marks
   *  component is active, and when the component is destroyed.
   */
  remove(marks: TMarks): void;
}
