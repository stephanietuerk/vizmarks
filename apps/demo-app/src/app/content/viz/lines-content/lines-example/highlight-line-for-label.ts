import {
  ExternalAction,
  LinesComponent,
  LinesGroupSelectionDatum,
  LinesMarkerDatum,
} from 'vizmarks';

/** Grays every line but the one with a label, and hides the markers of the other lines. */
export class HighlightLineForLabel<Datum> implements ExternalAction<
  string,
  LinesComponent<Datum>
> {
  apply(label: string, lines: LinesComponent<Datum>): void {
    lines.lineGroups
      .filter(([category]): boolean => label === category)
      .raise();

    lines.lineGroups
      .filter(([category]): boolean => label !== category)
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>('path')
      .style('stroke', '#ddd');

    lines.lineGroups
      .filter(([category]): boolean => label !== category)
      .selectAll<SVGCircleElement, LinesMarkerDatum>('circle')
      .style('display', 'none');
  }

  remove(lines: LinesComponent<Datum>): void {
    lines.lineGroups
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>('path')
      .style('stroke', null);
    lines.lineGroups
      .selectAll<SVGCircleElement, LinesMarkerDatum>('circle')
      .style('display', (d) => d.display);
    // Puts the raised line back in its place.
    lines.lineGroups.order();
  }
}
