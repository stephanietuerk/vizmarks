/** A point in chart coordinates, which are the units of the chart's SVG element. */
export interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

/** A rectangle in chart coordinates. `x` and `y` are its top left corner. */
export interface ChartRect extends ChartPoint {
  readonly height: number;
  readonly width: number;
}

/**
 * Describes one mark: the datum that it represents, the datum's values, and where the mark is
 *  drawn.
 *
 * Every marks component provides this type for its marks; they differ only in `Datum` and in the
 *  keys of `TValues`, which are the names of the component's dimensions.
 */
export interface MarkRecord<Datum = unknown, TValues = unknown> {
  /** The point that a tooltip or another element is attached to. Chosen by the marks component. */
  readonly anchor: ChartPoint;
  /** The rectangle that the mark is drawn in. */
  readonly bounds: ChartRect;
  /** The color of the mark. */
  readonly color: string;
  /** The config of the marks component that draws the mark. */
  readonly config: unknown;
  /** The object in the user's data that the mark represents. */
  readonly datum: Datum;
  /** The svg element of the mark, or null if the mark has no element of its own. */
  readonly element: SVGGraphicsElement | null;
  /** The same keys as `values`, formatted with each dimension's format. */
  readonly formatted: { readonly [K in keyof TValues]: string };
  /**
   * The records of every mark that the marks component draws at the same position on its shared
   *  dimension, in drawn order, including this record. Only this record for marks components
   *  that have no shared dimension. All records of a group have the same `group`.
   */
  readonly group: readonly MarkRecord<Datum, TValues>[];
  /** The index of `datum` in the data of the marks component's config. */
  readonly index: number;
  /** The value of each dimension of the marks component, as its value accessor returned it. */
  readonly values: TValues;
}
