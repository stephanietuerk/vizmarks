import { PositionScaleKind } from '../../core/types/scale';

/** Whether an axis shows ordinal values, on a band or point scale, or continuous ones. */
export type AxisKind = 'ordinal' | 'quantitative';

/**
 * Returns an error message if an axis of this kind cannot show a scale of the given kind, or null
 *  if it can. An ordinal axis shows an ordinal scale, and a quantitative axis shows a number or a
 *  date scale.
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
  const shownKind: AxisKind =
    scaleKind === 'ordinal' ? 'ordinal' : 'quantitative';
  if (kind === shownKind) return null;
  const article = shownKind === 'ordinal' ? 'an' : 'a';
  const values = scaleKind === 'ordinal' ? '' : ` of ${scaleKind}s`;
  return `The ${kind} ${dimension} axis was given ${article} ${shownKind} scale${values}. The axis must match the marks' ${dimension} dimension: use ${article} ${shownKind} ${dimension} axis, or give the marks ${kind === 'ordinal' ? 'an' : 'a'} ${kind} ${dimension} dimension.`;
}
