import { BarsInteractionOutput } from '../../../bars';
import { DataValue } from '../../../core/types/values';
import { EventType, HoverMoveAction } from '../../../events';
import { StackedBarsHost } from '../stacked-bars-events.directive';

export class StackedBarsHoverMoveEmitTooltipData<
  Datum,
  TCategoricalValue extends DataValue,
> implements HoverMoveAction<
  StackedBarsHost<Datum, TCategoricalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: StackedBarsHost<Datum, TCategoricalValue>): void {
    const tooltipData = host.getInteractionOutput(EventType.HoverMove);
    host.emitInteractionOutput(tooltipData);
  }

  onEnd(host: StackedBarsHost<Datum, TCategoricalValue>): void {
    host.emitInteractionOutput(null);
  }
}
