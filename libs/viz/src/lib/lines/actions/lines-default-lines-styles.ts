import { InteractionAction } from '../../interaction/interaction-action';
import { LinesInteraction } from '../lines-interaction';
import { LinesComponent } from '../lines.component';

/** Makes every line but the active one light gray, and draws the active line on top of the others. */
export class LinesDefaultLinesStyles<Datum> implements InteractionAction<
  LinesInteraction<Datum>,
  LinesComponent<Datum>
> {
  apply(point: LinesInteraction<Datum>, lines: LinesComponent<Datum>): void {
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
