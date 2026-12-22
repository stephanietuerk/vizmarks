import { Selection } from 'd3';
import { PositionScale } from '../../core/types/scale';
import { ElementSpacing } from '../../core/types/layout';
import { AXIS_CLASS } from '../axis-classes';
import { AxisSide } from '../side/axis-side';
import { AxisLabel } from './axis-label';

type AxisGroup = Selection<SVGGElement, unknown, null, undefined>;
type LabelSelection = Selection<SVGTextElement, unknown, null, undefined>;

interface AxisLabelOptions<Tick> {
  readonly group: AxisGroup;
  readonly label: AxisLabel;
  readonly side: AxisSide;
  readonly scale: PositionScale<Tick>;
  readonly margin: ElementSpacing;
}

export function drawAxisLabel<Tick>(options: AxisLabelOptions<Tick>): void {
  const { side } = options;
  if (side === 'top' || side === 'bottom') {
    drawXAxisLabel(options);
  } else if (options.label.position === 'middle') {
    drawRotatedYAxisLabel(options);
  } else {
    drawYAxisLabel(options);
  }
}

function drawXAxisLabel<Tick>({
  group,
  label,
  side,
  scale,
  margin,
}: AxisLabelOptions<Tick>): void {
  const spaceFromMarginEdge = 4;
  const [start, end] = scale.range();
  const positions = { start, middle: (end - start) / 2 + start, end };
  const x = label.offset.x + positions[label.position];
  const y =
    label.offset.y +
    (side === 'top'
      ? spaceFromMarginEdge - margin.top
      : margin.bottom - spaceFromMarginEdge);
  const { wrap } = label;

  const text = selectOrAppendLabel(group)
    .text(label.text ?? null)
    .attr('text-anchor', label.anchor)
    .attr('y', y)
    .style('visibility', wrap ? 'hidden' : 'visible');

  if (!wrap) {
    text.attr('x', x);
    return;
  }
  requestAnimationFrame(() => {
    wrap.wrap(text);
    text.attr('x', x).style('visibility', 'visible');
    text.selectAll('tspan').attr('x', x);
  });
}

function drawYAxisLabel<Tick>({
  group,
  label,
  scale,
}: AxisLabelOptions<Tick>): void {
  const [bottom, top] = scale.range();
  const { wrap } = label;

  const text = selectOrAppendLabel(group)
    .text(label.text ?? null)
    .attr('x', label.offset.x)
    .attr('y', label.offset.y + (label.position === 'start' ? top : bottom))
    .attr('transform', null)
    .attr('text-anchor', label.anchor)
    .attr('alignment-baseline', null);

  if (!wrap) return;
  text.style('visibility', 'hidden');
  requestAnimationFrame(() => {
    wrap.wrap(text);
    text.style('visibility', 'visible');
  });
}

/** Draws a label that is centered on a y axis, which reads from bottom to top. */
function drawRotatedYAxisLabel<Tick>({
  group,
  label,
  side,
  scale,
  margin,
}: AxisLabelOptions<Tick>): void {
  const rotate = 'rotate(-90)';
  const [bottom, top] = scale.range();
  // Rotated, so x runs up the axis and y runs away from it.
  const x = -1 * (label.offset.y + (bottom - top) / 2 + margin.top);
  const y =
    side === 'left' ? label.offset.x - margin.left + 1 : margin.right - 1;
  const alignmentBaseline = side === 'left' ? 'hanging' : 'baseline';
  const { wrap } = label;

  const text = selectOrAppendLabel(group)
    .text(label.text ?? null)
    .attr('x', x)
    .attr('y', y)
    .style('visibility', wrap ? 'hidden' : 'visible');

  if (!wrap) {
    text
      .attr('transform', rotate)
      .attr('text-anchor', label.anchor)
      .attr('alignment-baseline', alignmentBaseline);
    return;
  }
  requestAnimationFrame(() => {
    wrap.wrap(text);
    text.attr('transform', rotate).style('visibility', 'visible');
    text
      .selectAll('tspan')
      .attr('x', x)
      .attr('y', y)
      .attr('text-anchor', label.anchor)
      .attr('alignment-baseline', alignmentBaseline);
  });
}

function selectOrAppendLabel(group: AxisGroup): LabelSelection {
  const label = group.select<SVGTextElement>(`.${AXIS_CLASS.label}`);
  return label.empty()
    ? group.append('text').attr('class', AXIS_CLASS.label)
    : label;
}
