import { DataValue } from '../../../core/types/values';
import { EventAction, EventType } from '../../../events';
import { BarsHost } from '../bars-events.directive';
import { BarsInteractionOutput } from '../bars-interaction-output';

export class BarsClickEmitTooltipDataPauseOtherActions<
  Datum,
  TCategoricalValue extends DataValue,
> implements EventAction<
  BarsHost<Datum, TCategoricalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: BarsHost<Datum, TCategoricalValue>) {
    const output = host.getInteractionOutput(EventType.Click);
    host.disableOtherActions(EventType.Click);
    host.emitInteractionOutput(output);
  }

  onEnd(host: BarsHost<Datum, TCategoricalValue>) {
    host.resumeOtherActions(EventType.Click);
    host.emitInteractionOutput(null);
  }
}
