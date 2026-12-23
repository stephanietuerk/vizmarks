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

/** A datum that a mark draws, described in terms of the mark's dimensions. */
export interface InteractionDatum<Datum = unknown, TValues = unknown> {
  /** The color the datum is drawn with. */
  readonly color: string;
  /** The row of the user's data. */
  readonly datum: Datum;
  /** The same keys as `values`, formatted with each dimension's format. */
  readonly formatted: { readonly [K in keyof TValues]: string };
  /** The index of `datum` in the data of the mark's config. */
  readonly index: number;
  /** The value of each of the mark's dimensions, as its value accessor returned it. */
  readonly values: TValues;
}

/**
 * What a mark reports about the datum at a position in the chart.
 *
 * It describes data and where that data is drawn, not an event. Every mark reports this
 *  type; marks differ only in `Datum` and in the keys of `TValues`, which are the names of
 *  the mark's dimensions.
 */
export interface MarkInteraction<
  Datum = unknown,
  TValues = unknown,
> extends InteractionDatum<Datum, TValues> {
  /** The point that the mark chooses for things that attach to the datum, such as tooltips. */
  readonly anchor: ChartPoint;
  /** The rectangle the datum is drawn in. */
  readonly bounds: ChartRect;
  /** The config of the mark that reports the interaction. */
  readonly config: unknown;
  /** The drawn element, or null for marks that find the datum by distance. */
  readonly element: SVGGraphicsElement | null;
  /**
   * Every datum that the mark draws at the same position on its shared dimension, in drawn
   *  order, including the datum of this interaction. Empty for marks that have no shared
   *  dimension.
   */
  readonly group: readonly InteractionDatum<Datum, TValues>[];
}
