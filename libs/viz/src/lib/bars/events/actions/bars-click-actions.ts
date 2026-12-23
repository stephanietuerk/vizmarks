import { DataValue } from '../../../core/types/values';
import { EventAction, EventType } from '../../../events';
import { BarsHost } from '../bars-events.directive';
import { BarsInteractionOutput } from '../bars-interaction-output';

export class BarsClickEmitTooltipDataPauseOtherActions<
  Datum,
  TOrdinalValue extends DataValue,
> implements EventAction<
  BarsHost<Datum, TOrdinalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: BarsHost<Datum, TOrdinalValue>) {
    const output = host.getInteractionOutput(EventType.Click);
    if (!output) {
      return;
    }
    host.disableOtherActions(EventType.Click);
    host.emitInteractionOutput(output);
  }

  onEnd(host: BarsHost<Datum, TOrdinalValue>) {
    host.resumeOtherActions(EventType.Click);
    host.emitInteractionOutput(null);
  }
}
