/** What the user asked for of the markers that are drawn for each datum. */
export interface PointMarkers<Datum> {
  readonly datumClass: (d: Datum, i: number) => string;
  readonly display: (d: Datum) => boolean;
  readonly growByOnHover: number;
  readonly radius: number;
}
