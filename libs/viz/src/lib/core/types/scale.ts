/**
 * A scale that maps values from a chart dimension to pixel positions along an axis.
 *
 * Declares only what marks and axes read, so that they do not need to know which D3 scale
 *  they were given. D3's continuous, time, band and point scales all satisfy it. A scale
 *  called with a value outside a categorical domain returns undefined. Only band and point
 *  scales have `bandwidth`; use `getBandwidth` to read it.
 */
export interface PositionScale<Domain> {
  (value: Domain): number | undefined;
  domain: () => Domain[];
  range: () => number[];
  copy: () => this;
  bandwidth?: () => number;
}

/**
 * The kind of values that a position scale holds: categorical values on a band or point scale, or
 *  quantitative values or dates on a continuous scale. The same as the `kind` of the chart position
 *  dimension that the scale is made from.
 */
export type PositionScaleKind = 'categorical' | 'quantitative' | 'date';

/** Whether a position scale is a band or point scale. */
export function hasBandwidth<Domain>(scale: PositionScale<Domain>): boolean {
  return scale.bandwidth !== undefined;
}

/** Returns the bandwidth of a position scale, or throws if the scale does not have one. */
export function getBandwidth<Domain>(scale: PositionScale<Domain>): number {
  if (scale.bandwidth === undefined) {
    throw new Error(
      'Expected a band scale, but the given position scale has no bandwidth. Use a categorical dimension for this axis.'
    );
  }
  return scale.bandwidth();
}

/**
 * Returns the position of a value that a mark's config says can be placed, or throws if the
 *  scale has no position for it.
 *
 * Also throws for a missing value if the scale is continuous, even if the scale's `unknown`
 *  would give it a position. A band or point scale can hold null or undefined in its domain, as
 *  it holds any other categorical value.
 *
 * @param markName A user-intelligible name for the mark. Used for error messages. Should be title cased.
 */
export function requirePosition<Domain>(
  scale: PositionScale<Domain>,
  value: NoInfer<Domain> | null | undefined,
  markName: string
): number {
  if ((value === null || value === undefined) && !hasBandwidth(scale)) {
    throw new Error(
      `${markName}: a row that the config says can be drawn has no value to position.`
    );
  }
  const position = scale(value);
  if (position === undefined) {
    throw new Error(
      `${markName}: the chart's scale has no position for "${String(value)}". The scales in the chart were not made from this config.`
    );
  }
  return position;
}

/**
 * A scale that maps values from a map's attribute data to a range, typically of colors.
 *
 * Declares only what map marks and legends read, so that they do not need to know which D3
 *  scale they were given. D3's continuous, quantize, quantile, threshold and ordinal scales all
 *  satisfy it. Only quantize, quantile and threshold scales have `invertExtent`; use
 *  `getInvertExtent` to read it.
 */
export interface AttributeScale<Value, Range> {
  (value: Value): Range;
  domain: () => Value[];
  range: () => Range[];
  invertExtent?: (value: Range) => [Value | undefined, Value | undefined];
}

/**
 * Returns the extent of the domain values that an attribute scale maps to a range value, or
 *  throws if the scale does not map extents to range values.
 */
export function getInvertExtent<Value, Range>(
  scale: AttributeScale<Value, Range>,
  value: Range
): [Value | undefined, Value | undefined] {
  if (scale.invertExtent === undefined) {
    throw new Error(
      'Expected a quantize, quantile or threshold scale, but the given attribute scale has no invertExtent. Use a binned quantitative dimension for this scale.'
    );
  }
  return scale.invertExtent(value);
}
