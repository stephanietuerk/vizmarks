import { MarkAction } from '../../interaction/mark-action';
import { DotRecord } from '../dot-record';
import { DotsComponent } from '../dots.component';

/** Makes every dot but the active one light gray, and draws the active dot on top of the others. */
export class DotsDefaultStyles<Datum> implements MarkAction<
  DotRecord<Datum>,
  DotsComponent<Datum>
> {
  apply(dot: DotRecord<Datum>, dots: DotsComponent<Datum>): void {
    dots.dotGroups
      .filter((d) => d.index !== dot.index)
      .selectAll('circle')
      .style('fill', '#ccc');
    dots.dotGroups
      .filter((d) => d.index === dot.index)
      .raise()
      .selectAll('circle')
      // An external action can have set another fill.
      .style('fill', null);
  }

  remove(dots: DotsComponent<Datum>): void {
    dots.dotGroups.selectAll('circle').style('fill', null);
    // Puts the raised dot back in its place.
    dots.dotGroups.order();
  }
}
