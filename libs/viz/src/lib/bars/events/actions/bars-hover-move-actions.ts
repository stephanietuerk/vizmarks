import { DataValue } from '../../../core/types/values';
import { EventType, HoverMoveAction } from '../../../events';
import { BarsHost } from '../bars-events.directive';
import { BarsInteractionOutput } from '../bars-interaction-output';

export class BarsHoverMoveEmitTooltipData<
  Datum,
  TCategoricalValue extends DataValue,
> implements HoverMoveAction<
  BarsHost<Datum, TCategoricalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: BarsHost<Datum, TCategoricalValue>): void {
    const output = host.getInteractionOutput(EventType.HoverMove);
    host.emitInteractionOutput(output);
  }

  onEnd(host: BarsHost<Datum, TCategoricalValue>): void {
    host.emitInteractionOutput(null);
  }
}
