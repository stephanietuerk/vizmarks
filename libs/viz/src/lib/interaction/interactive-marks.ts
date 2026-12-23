import { ChartPoint, MarksInteraction } from './marks-interaction';

/** A marks component that can report what it draws, by position in the chart or by datum. */
export interface InteractiveMarks<
  TInteraction extends MarksInteraction = MarksInteraction,
> {
  /**
   * Returns what the component draws at the pointer, or null if it draws nothing there.
   *
   * @param pointer The pointer's position in chart coordinates.
   * @param target The element under the pointer, if it is known. It can belong to another
   *  marks component.
   */
  interactionAt(
    pointer: ChartPoint,
    target: Element | null
  ): TInteraction | null;

  /**
   * Returns the interaction for one datum, or null if the component does not draw it.
   *
   * @param index The index of the datum in the data of the component's config.
   */
  interactionFor(index: number): TInteraction | null;
}
