import { MarkAction } from '../../interaction/mark-action';
import { LinePointRecord } from '../line-point-record';
import { LinesComponent } from '../lines.component';

/**
 * Makes every line but that of the active point light gray, and draws that line on top of the
 *  others.
 */
export class LinesDefaultLinesStyles<Datum> implements MarkAction<
  LinePointRecord<Datum>,
  LinesComponent<Datum>
> {
  apply(point: LinePointRecord<Datum>, lines: LinesComponent<Datum>): void {
    lines.lineGroups
      .filter(([category]) => category !== point.values.color)
      .selectAll('path')
      .style('stroke', '#ddd');
    lines.lineGroups
      .filter(([category]) => category === point.values.color)
      .raise()
      .selectAll('path')
      // An external action can have set another stroke.
      .style('stroke', null);
  }

  remove(lines: LinesComponent<Datum>): void {
    lines.lineGroups.selectAll('path').style('stroke', null);
    // Puts the raised line back in its place.
    lines.lineGroups.order();
  }
}
