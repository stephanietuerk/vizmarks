import { DataValue } from '../../../core/types/values';
import { EventAction, EventType } from '../../../events';
import { BarsHost } from '../bars-events.directive';
import { BarsInteractionOutput } from '../bars-interaction-output';

export class BarsHoverShowLabels<
  Datum,
  TCategoricalValue extends DataValue,
> implements EventAction<
  BarsHost<Datum, TCategoricalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: BarsHost<Datum, TCategoricalValue>): void {
    host.marks.barGroups
      .filter((d) => d === host.getBarDatum().index)
      .select('text')
      .style('display', null);
  }

  onEnd(host: BarsHost<Datum, TCategoricalValue>): void {
    host.marks.barGroups
      .filter((d) => d === host.getBarDatum().index)
      .select('text')
      .style('display', 'none');
  }
}

export class BarsHoverEmitTooltipData<
  Datum,
  TCategoricalValue extends DataValue,
> implements EventAction<
  BarsHost<Datum, TCategoricalValue>,
  BarsInteractionOutput<Datum>
> {
  onStart(host: BarsHost<Datum, TCategoricalValue>): void {
    const output = host.getInteractionOutput(EventType.Hover);
    host.emitInteractionOutput(output);
  }

  onEnd(host: BarsHost<Datum, TCategoricalValue>): void {
    host.emitInteractionOutput(null);
  }
}
