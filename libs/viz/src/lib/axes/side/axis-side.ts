import { Axis, axisBottom, axisLeft, axisRight, axisTop } from 'd3';
import { PositionScale, PositionScaleKind } from '../../core/types/scale';
import { DataValue } from '../../core/types/values';

export type XAxisSide = 'top' | 'bottom';
export type YAxisSide = 'left' | 'right';

/** The side of the chart that an axis is drawn on. Also says whether it is an x or a y axis. */
export type AxisSide = XAxisSide | YAxisSide;

/**
 * The x and y scales of a chart and their kinds, from which an axis needs only the ranges, the
 *  position of zero and whether a scale is quantitative.
 */
interface PositionScales {
  readonly x: PositionScale<DataValue>;
  readonly y: PositionScale<DataValue>;
  readonly kinds: {
    readonly x: PositionScaleKind;
    readonly y: PositionScaleKind;
  };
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
 *  other axis, or null if the other axis does not have numbers on both sides of zero.
 */
export function getZeroBaselineTranslate(
  side: AxisSide,
  scales: PositionScales
): string | null {
  const { crossDimension, crossRangeIndex } = PLACEMENTS[side];
  // A categorical scale has no position for zero, and zero on a date scale is 1 January 1970.
  if (scales.kinds[crossDimension] !== 'quantitative') return null;
  const crossScale = scales[crossDimension];
  if (!hasNumbersOnBothSidesOfZero(crossScale)) return null;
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

function hasNumbersOnBothSidesOfZero(scale: PositionScale<DataValue>): boolean {
  const domain = scale.domain();
  if (domain.length > 2) return false;
  return Number(domain[0]) < 0 && Number(domain[1]) > 0;
}

/** The chart's configured size, which sets the length of an axis. */
interface ConfiguredSize {
  readonly configuredWidth: () => number | null | undefined;
  readonly configuredHeight: () => number | null | undefined;
}

/**
 * Returns the length of an axis on this side, from the chart's configured width or height. Zero if
 *  the chart has no configured size.
 */
export function getAxisLength(side: AxisSide, size: ConfiguredSize): number {
  return PLACEMENTS[side].dimension === 'x'
    ? (size.configuredWidth() ?? 0)
    : (size.configuredHeight() ?? 0);
}
