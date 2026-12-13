/**
 * A scale that maps values from a chart dimension to pixel positions along an axis.
 *
 * Declares only what marks and axes read, so that they do not need to know which D3 scale
 *  they were given. D3's continuous, time, band and point scales all satisfy it. A scale
 *  called with a value outside an ordinal domain returns undefined. Only band and point
 *  scales have `bandwidth`; use `getBandwidth` to read it.
 */
export interface PositionScale<Domain> {
  (value: Domain): number | undefined;
  domain: () => Domain[];
  range: () => number[];
  copy: () => this;
  bandwidth?: () => number;
}

/** Returns the bandwidth of a position scale, or throws if the scale does not have one. */
export function getBandwidth<Domain>(scale: PositionScale<Domain>): number {
  if (scale.bandwidth === undefined) {
    throw new Error(
      'Expected a band scale, but the given position scale has no bandwidth. Use an ordinal dimension for this axis.'
    );
  }
  return scale.bandwidth();
}
