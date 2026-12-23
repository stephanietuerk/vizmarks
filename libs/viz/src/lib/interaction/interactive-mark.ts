import { ChartPoint, MarkInteraction } from './mark-interaction';

/** A mark that can report what it draws, by position in the chart or by datum. */
export interface InteractiveMark<
  TInteraction extends MarkInteraction = MarkInteraction,
> {
  /**
   * Returns what the mark draws at the pointer, or null if it draws nothing there.
   *
   * @param pointer The pointer's position in chart coordinates.
   * @param target The element under the pointer, if it is known. It can belong to another mark.
   */
  interactionAt(
    pointer: ChartPoint,
    target: Element | null
  ): TInteraction | null;

  /**
   * Returns the interaction for one datum, or null if the mark does not draw it.
   *
   * @param index The index of the datum in the data of the mark's config.
   */
  interactionFor(index: number): TInteraction | null;
}
