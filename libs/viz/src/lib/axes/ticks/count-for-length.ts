import { PositionScale } from '../../core/types/scale';

/**
 * Returns the length that an axis is drawn at: the extent of its scale's range. The range excludes
 *  the chart's margins and is in the units that the tick labels are drawn in, so it follows the
 *  chart's drawn size.
 */
export function getAxisLength(
  scale: Pick<PositionScale<unknown>, 'range'>
): number {
  const range = scale.range();
  return Math.abs(range[range.length - 1] - range[0]);
}

/** Returns the number of ticks that fit in the length at the spacing. At least 1. */
export function getCountForLength(length: number, spacing: number): number {
  return Math.max(1, Math.floor(length / spacing));
}
