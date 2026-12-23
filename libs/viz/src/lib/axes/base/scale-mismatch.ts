import { PositionScaleKind } from '../../core/types/scale';

/**
 * Whether an axis shows categorical values, on a band or point scale, quantitative values, or
 *  dates. Each kind of axis shows the scale of the same kind, which is also the kind of its
 *  dimension.
 */
export type AxisKind = 'categorical' | 'quantitative' | 'date';

/**
 * Returns an error message if an axis of this kind cannot show a scale of the given kind, or null
 *  if it can. An axis shows only a scale of its own kind.
 *
 * @param scaleKind The kind that the chart's primary marks published with the scale. Undefined
 *  if they published the scale without one, which no axis can show.
 */
export function getScaleMismatch(
  kind: AxisKind,
  dimension: 'x' | 'y',
  scaleKind: PositionScaleKind | undefined
): string | null {
  if (scaleKind === undefined) {
    return `The ${kind} ${dimension} axis was given scales without their kinds. Primary marks must publish \`kinds\` with their scales: the \`kind\` of the dimension that each scale is made from.`;
  }
  if (kind === scaleKind) return null;
  return `The ${kind} ${dimension} axis was given a ${scaleKind} scale. The axis must match the marks' ${dimension} dimension: use a ${scaleKind} ${dimension} axis, or give the marks a ${kind} ${dimension} dimension.`;
}
