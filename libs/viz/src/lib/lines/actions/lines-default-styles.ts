import { MarkAction } from '../../interaction/mark-action';
import { LinePointRecord } from '../line-point-record';
import { LinesComponent } from '../lines.component';
import { LinesDefaultLinesStyles } from './lines-default-lines-styles';
import { LinesDefaultMarkersStyles } from './lines-default-markers-styles';

/**
 * Applies `LinesDefaultLinesStyles` and, if the lines have point markers,
 *  `LinesDefaultMarkersStyles`.
 */
export class LinesDefaultStyles<Datum> implements MarkAction<
  LinePointRecord<Datum>,
  LinesComponent<Datum>
> {
  private readonly linesStyles = new LinesDefaultLinesStyles<Datum>();
  private readonly markersStyles = new LinesDefaultMarkersStyles<Datum>();

  apply(point: LinePointRecord<Datum>, lines: LinesComponent<Datum>): void {
    this.linesStyles.apply(point, lines);
    this.markersStyles.apply(point, lines);
  }

  remove(lines: LinesComponent<Datum>): void {
    this.linesStyles.remove(lines);
    this.markersStyles.remove(lines);
  }
}
