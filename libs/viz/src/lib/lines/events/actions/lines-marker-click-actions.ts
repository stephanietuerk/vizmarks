import { EventAction, EventType } from '../../../events';
import { LinesHost } from '../lines-events.directive';

export class LinesMarkerClickEmitTooltipData<Datum> implements EventAction<
  LinesHost<Datum>
> {
  onStart(host: LinesHost<Datum>) {
    const tooltipData = host.getInteractionOutput(EventType.Click);
    if (!tooltipData) {
      return;
    }
    host.disableOtherActions(EventType.Click);
    const { pointMarkers } = host.marks.config.spec;
    if (pointMarkers) {
      host
        .getClosestMarker()
        .attr('r', pointMarkers.radius + pointMarkers.growByOnHover)
        .raise();
    }
    host.emitInteractionOutput(tooltipData);
  }

  onEnd(host: LinesHost<Datum>) {
    const { pointMarkers } = host.marks.config.spec;
    if (pointMarkers) {
      host.getClosestMarker().attr('r', pointMarkers.radius);
    }
    host.resumeOtherActions(EventType.Click);
    host.emitInteractionOutput(null);
  }
}
