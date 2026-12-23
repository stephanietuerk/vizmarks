import { InteractionAction } from '../../interaction/interaction-action';
import { LinesMarkerDatum } from '../config/lines-config';
import { LinesInteraction } from '../lines-interaction';
import { LinesComponent } from '../lines.component';

/**
 * Shows the marker of the active point, enlarged by the `growByOnHover` of the point markers,
 *  and hides every other marker. The active marker is shown even if the config does not
 *  display it. Does nothing if the lines have no point markers.
 */
export class LinesDefaultMarkersStyles<Datum> implements InteractionAction<
  LinesInteraction<Datum>,
  LinesComponent<Datum>
> {
  apply(point: LinesInteraction<Datum>, lines: LinesComponent<Datum>): void {
    const { pointMarkers } = lines.config.spec;
    if (!pointMarkers) return;
    const markers = this.selectMarkers(lines);
    markers.filter((d) => d.index !== point.index).style('display', 'none');
    markers
      .filter((d) => d.index === point.index)
      .style('display', 'block')
      .attr('r', pointMarkers.radius + pointMarkers.growByOnHover)
      .raise();
  }

  remove(lines: LinesComponent<Datum>): void {
    const { pointMarkers } = lines.config.spec;
    if (!pointMarkers) return;
    // `sort` puts the raised marker back among the markers. The label of a line is above them.
    this.selectMarkers(lines)
      .style('display', (d) => d.display)
      .attr('r', pointMarkers.radius)
      .sort((a, b) => a.index - b.index);
    lines.lineGroups.selectAll(`.${lines.class.label}`).raise();
  }

  private selectMarkers(lines: LinesComponent<Datum>) {
    return lines.lineGroups.selectAll<SVGCircleElement, LinesMarkerDatum>(
      `.${lines.class.marker}`
    );
  }
}
