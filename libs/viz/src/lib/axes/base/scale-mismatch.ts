import { hasBandwidth, PositionScale } from '../../core/types/scale';

/** Whether an axis shows ordinal values, on a band or point scale, or continuous ones. */
export type AxisKind = 'ordinal' | 'quantitative';

/** Returns an error message if an axis of this kind cannot show the scale, or null if it can. */
export function getScaleMismatch<Tick>(
  kind: AxisKind,
  dimension: 'x' | 'y',
  scale: PositionScale<Tick>
): string | null {
  const scaleKind: AxisKind = hasBandwidth(scale) ? 'ordinal' : 'quantitative';
  if (kind === scaleKind) return null;
  const article = scaleKind === 'ordinal' ? 'an' : 'a';
  return `The ${kind} ${dimension} axis was given ${article} ${scaleKind} scale. The axis must match the marks' ${dimension} dimension: use ${article} ${scaleKind} ${dimension} axis, or give the marks ${kind === 'ordinal' ? 'an' : 'a'} ${kind} ${dimension} dimension.`;
}
