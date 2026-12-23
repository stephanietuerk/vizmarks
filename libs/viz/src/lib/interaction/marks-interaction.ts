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

/** One drawn datum, described in terms of the dimensions of its marks component. */
export interface InteractionDatum<Datum = unknown, TValues = unknown> {
  /** The color the datum is drawn with. */
  readonly color: string;
  /** The row of the user's data. */
  readonly datum: Datum;
  /** The same keys as `values`, formatted with each dimension's format. */
  readonly formatted: { readonly [K in keyof TValues]: string };
  /** The index of `datum` in the data of the marks component's config. */
  readonly index: number;
  /** The value of each dimension of the marks component, as its value accessor returned it. */
  readonly values: TValues;
}

/**
 * What a marks component reports about the datum at a position in the chart.
 *
 * It describes data and where that data is drawn, not an event. Every marks
 *  component reports this type; they differ only in `Datum` and in the keys of `TValues`, which
 *  are the names of the component's dimensions.
 */
export interface MarksInteraction<
  Datum = unknown,
  TValues = unknown,
> extends InteractionDatum<Datum, TValues> {
  /** The point for things that attach to the datum, such as tooltips. Chosen by the marks component. */
  readonly anchor: ChartPoint;
  /** The rectangle the datum is drawn in. */
  readonly bounds: ChartRect;
  /** The config of the marks component that reports the interaction. */
  readonly config: unknown;
  /** The drawn element, or null for marks components that find the datum by distance. */
  readonly element: SVGGraphicsElement | null;
  /**
   * Every datum that the marks component draws at the same position on its shared dimension, in
   *  drawn order, including the datum of this interaction. Empty for marks components that have
   *  no shared dimension.
   */
  readonly group: readonly InteractionDatum<Datum, TValues>[];
}
