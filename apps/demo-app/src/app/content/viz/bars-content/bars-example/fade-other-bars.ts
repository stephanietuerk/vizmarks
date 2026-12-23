import { select } from 'd3';
import {
  BarsComponent,
  BarsInteraction,
  DataValue,
  InteractionAction,
} from 'vizmarks';

/** Fades every bar except the one that is hovered or pinned. */
export class FadeOtherBars<
  Datum,
  TOrdinalValue extends DataValue,
> implements InteractionAction<
  BarsInteraction<Datum, TOrdinalValue>,
  BarsComponent<Datum, TOrdinalValue>
> {
  apply(
    bar: BarsInteraction<Datum, TOrdinalValue>,
    bars: BarsComponent<Datum, TOrdinalValue>
  ): void {
    this.selectBars(bars).style('opacity', function () {
      return this === bar.element ? null : 0.4;
    });
  }

  remove(bars: BarsComponent<Datum, TOrdinalValue>): void {
    this.selectBars(bars).style('opacity', null);
  }

  private selectBars(bars: BarsComponent<Datum, TOrdinalValue>) {
    return select<SVGGElement, unknown>(bars.elRef.nativeElement).selectAll<
      SVGRectElement,
      unknown
    >(`.${bars.class.bar}`);
  }
}
