import { PositionScaleKind } from '../../core/types/scale';

/**
 * Whether an axis shows ordinal values, on a band or point scale, numbers, or dates. An axis of
 *  numbers is a quantitative axis.
 */
export type AxisKind = 'ordinal' | 'quantitative' | 'date';

/** The kind of scale that each kind of axis shows, which is also the kind of its dimension. */
const SCALE_KIND_OF_AXIS: Record<AxisKind, PositionScaleKind> = {
  ordinal: 'ordinal',
  quantitative: 'number',
  date: 'date',
};

/** The kind of axis that shows each kind of scale. */
const AXIS_KIND_OF_SCALE: Record<PositionScaleKind, AxisKind> = {
  ordinal: 'ordinal',
  number: 'quantitative',
  date: 'date',
};

const SCALE_DESCRIPTION: Record<PositionScaleKind, string> = {
  ordinal: 'an ordinal scale',
  number: 'a scale of numbers',
  date: 'a scale of dates',
};

/**
 * Returns an error message if an axis of this kind cannot show a scale of the given kind, or null
 *  if it can. An ordinal axis shows an ordinal scale, a quantitative axis a scale of numbers, and a
 *  date axis a scale of dates.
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
  if (SCALE_KIND_OF_AXIS[kind] === scaleKind) return null;
  const axisToUse = AXIS_KIND_OF_SCALE[scaleKind];
  const dimensionToUse = SCALE_KIND_OF_AXIS[kind];
  return `The ${kind} ${dimension} axis was given ${SCALE_DESCRIPTION[scaleKind]}. The axis must match the marks' ${dimension} dimension: use ${withArticle(axisToUse)} ${dimension} axis, or give the marks ${withArticle(dimensionToUse)} ${dimension} dimension.`;
}

function withArticle(word: string): string {
  return `${word === 'ordinal' ? 'an' : 'a'} ${word}`;
}
