import { Axis, axisBottom, axisLeft, axisRight, axisTop } from 'd3';
import { hasBandwidth, PositionScale } from '../../core/types/scale';
import { DataValue } from '../../core/types/values';

export type XAxisSide = 'top' | 'bottom';
export type YAxisSide = 'left' | 'right';

/** The side of the chart that an axis is drawn on. Also says whether it is an x or a y axis. */
export type AxisSide = XAxisSide | YAxisSide;

/** The x and y scales of a chart, from which an axis needs only the position of zero and the ranges. */
interface PositionScales {
  readonly x: PositionScale<DataValue>;
  readonly y: PositionScale<DataValue>;
}

/** Everything about drawing an axis that depends only on its side. */
interface AxisPlacement {
  /** The chart dimension whose scale the axis shows. */
  readonly dimension: 'x' | 'y';
  /** The dimension that the axis is positioned along. */
  readonly crossDimension: 'x' | 'y';
  /** Which end of the cross scale's range the axis sits at. A y range runs from bottom to top. */
  readonly crossRangeIndex: 0 | 1;
  readonly createAxis: <Tick extends DataValue>(
    scale: PositionScale<Tick>
  ) => Axis<Tick>;
}

const PLACEMENTS: Readonly<Record<AxisSide, AxisPlacement>> = {
  top: {
    dimension: 'x',
    crossDimension: 'y',
    crossRangeIndex: 1,
    createAxis: axisTop,
  },
  bottom: {
    dimension: 'x',
    crossDimension: 'y',
    crossRangeIndex: 0,
    createAxis: axisBottom,
  },
  left: {
    dimension: 'y',
    crossDimension: 'x',
    crossRangeIndex: 0,
    createAxis: axisLeft,
  },
  right: {
    dimension: 'y',
    crossDimension: 'x',
    crossRangeIndex: 1,
    createAxis: axisRight,
  },
};

export function getAxisPlacement(side: AxisSide): AxisPlacement {
  return PLACEMENTS[side];
}

/** Returns the SVG transform that puts an axis at its side of the chart. */
export function getAxisTranslate(
  side: AxisSide,
  scales: PositionScales
): string {
  const { crossDimension, crossRangeIndex } = PLACEMENTS[side];
  return translateAlong(
    crossDimension,
    scales[crossDimension].range()[crossRangeIndex]
  );
}

/**
 * Returns the SVG transform that moves an axis line from its side of the chart to zero on the
 *  other axis, or null if the other axis does not have values on both sides of zero.
 */
export function getZeroBaselineTranslate(
  side: AxisSide,
  scales: PositionScales
): string | null {
  const { crossDimension, crossRangeIndex } = PLACEMENTS[side];
  const crossScale = scales[crossDimension];
  if (!hasValuesOnBothSidesOfZero(crossScale)) return null;
  const zero = crossScale(0);
  if (zero === undefined) return null;
  return translateAlong(
    crossDimension,
    zero - crossScale.range()[crossRangeIndex]
  );
}

function translateAlong(dimension: 'x' | 'y', distance: number): string {
  return dimension === 'x'
    ? `translate(${distance}, 0)`
    : `translate(0, ${distance})`;
}

function hasValuesOnBothSidesOfZero(scale: PositionScale<DataValue>): boolean {
  const domain = scale.domain();
  // An ordinal scale has no position for zero, and zero on a date scale is 1 January 1970.
  if (hasBandwidth(scale) || domain[0] instanceof Date) return false;
  if (domain.length > 2) return false;
  return Number(domain[0]) < 0 && Number(domain[1]) > 0;
}
