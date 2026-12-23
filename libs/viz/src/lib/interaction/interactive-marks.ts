import { ChartPoint, MarkRecord } from './mark-record';

/** A marks component that provides records of its marks, by position in the chart or by datum. */
export interface InteractiveMarks<TMarkRecord extends MarkRecord = MarkRecord> {
  /**
   * Returns the record of the mark at the pointer, or null if there is none.
   *
   * @param pointer The pointer's position in chart coordinates.
   * @param target The element under the pointer, if it is known. It can belong to another
   *  marks component.
   */
  markRecordAt(pointer: ChartPoint, target: Element | null): TMarkRecord | null;

  /**
   * Returns the record of the mark that represents a datum, or null if there is none.
   *
   * @param index The index of the datum in the data of the component's config.
   */
  markRecordFor(index: number): TMarkRecord | null;
}
