import { ChartPoint } from '../../../interaction/marks-interaction';

/**
 * Converts a point in chart coordinates to a position in the browser window, in CSS pixels. The
 *  SVG element's matrix includes its place on the page, scrolling, and the scale and alignment
 *  of its `viewBox`.
 */
export function getClientPoint(
  svg: SVGSVGElement,
  point: ChartPoint
): ChartPoint {
  const matrix = svg.getScreenCTM();
  // An SVG that is not displayed has no matrix.
  if (!matrix) return point;
  const { x, y } = new DOMPoint(point.x, point.y).matrixTransform(matrix);
  return { x, y };
}
