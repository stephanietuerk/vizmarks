import { EventType, HoverMoveAction } from '../../../events';
import { LinesMarkerDatum } from '../../config/lines-config';
import { LinesGroupSelectionDatum } from '../../lines.component';
import { LinesHost } from '../lines-events.directive';

/**
 * A suggested default action for the hover and move event on lines.
 *
 * This action changes the color of the non-closest-to-pointer lines
 *  to a light gray.
 */
export class LinesHoverMoveDefaultLinesStyles<Datum> implements HoverMoveAction<
  LinesHost<Datum>
> {
  onStart(host: LinesHost<Datum>): void {
    host
      .getClosestLineGroup()
      .raise()
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>('path')
      .style('stroke', null);

    host
      .getOtherLineGroups()
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>('path')
      .style('stroke', '#ddd');
  }

  onEnd(directive: LinesHost<Datum>): void {
    directive.marks.lineGroups
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>('path')
      .style('stroke', null);
  }
}

/**
 * A suggested default action for the hover and move event on line markers.
 *
 * This action makes line markers on non-closest-to-pointer lines invisible,
 *  and at the same time enlarges the marker on the "selected" line that is
 *  closest to the pointer by a specified amount.
 */
export class LinesHoverMoveDefaultMarkersStyles<
  Datum,
> implements HoverMoveAction<LinesHost<Datum>> {
  onStart(host: LinesHost<Datum>): void {
    const { pointMarkers } = host.marks.config.spec;
    if (!pointMarkers) {
      return;
    }
    host
      .getClosestMarker()
      .style('display', 'block')
      .attr('r', pointMarkers.radius + pointMarkers.growByOnHover)
      .raise();

    host.getOtherMarkers().style('display', 'none');
  }

  onEnd(host: LinesHost<Datum>): void {
    const { pointMarkers } = host.marks.config.spec;
    if (!pointMarkers) {
      return;
    }
    host.marks.lineGroups
      .selectAll<SVGCircleElement, LinesMarkerDatum>('circle')
      .style('display', (d) => d.display)
      .attr('r', pointMarkers.radius);
  }
}

/**
 * A collection of suggested default actions for the hover and move event
 *  on lines and line markers.
 *
 * Applies either Line Markers action or a Hover Dot action depending on
 *  whether line markers are used.
 */
export class LinesHoverMoveDefaultStyles<Datum> implements HoverMoveAction<
  LinesHost<Datum>
> {
  linesStyles: HoverMoveAction<LinesHost<Datum>>;
  markersStyles: HoverMoveAction<LinesHost<Datum>>;

  constructor() {
    this.linesStyles = new LinesHoverMoveDefaultLinesStyles();
    this.markersStyles = new LinesHoverMoveDefaultMarkersStyles();
  }

  onStart(host: LinesHost<Datum>) {
    this.linesStyles.onStart(host);
    if (host.marks.config.spec.pointMarkers) {
      this.markersStyles.onStart(host);
    }
  }

  onEnd(host: LinesHost<Datum>) {
    this.linesStyles.onEnd(host);
    if (host.marks.config.spec.pointMarkers) {
      this.markersStyles.onEnd(host);
    }
  }
}

export class LinesHoverMoveEmitTooltipData<Datum> implements HoverMoveAction<
  LinesHost<Datum>
> {
  onStart(host: LinesHost<Datum>): void {
    const tooltipData = host.getInteractionOutput(EventType.HoverMove);
    if (!tooltipData) {
      return;
    }
    host.emitInteractionOutput(tooltipData);
  }

  onEnd(host: LinesHost<Datum>): void {
    host.emitInteractionOutput(null);
  }
}
