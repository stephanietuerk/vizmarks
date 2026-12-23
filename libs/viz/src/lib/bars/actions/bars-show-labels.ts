import { select } from 'd3';
import { DataValue } from '../../core/types/values';
import { MarkAction } from '../../interaction/mark-action';
import { BarRecord } from '../bar-record';
import { BarDatum, BarsComponent } from '../bars.component';

/**
 * Shows the label of the active bar. For use with labels that are created but not displayed,
 *  which `labels((labels) => labels.display(false))` on the config builder makes.
 *
 * Has no effect on stacked bars, which have no labels.
 */
export class BarsShowLabels<
  Datum,
  TOrdinalValue extends DataValue,
> implements MarkAction<
  BarRecord<Datum, TOrdinalValue>,
  BarsComponent<Datum, TOrdinalValue>
> {
  apply(
    bar: BarRecord<Datum, TOrdinalValue>,
    bars: BarsComponent<Datum, TOrdinalValue>
  ): void {
    this.selectLabels(bars)
      .filter((d) => d.index === bar.index)
      .style('display', null);
  }

  remove(bars: BarsComponent<Datum, TOrdinalValue>): void {
    const display = bars.config.spec.labels?.display ? null : 'none';
    this.selectLabels(bars).style('display', () => display);
  }

  private selectLabels(bars: BarsComponent<Datum, TOrdinalValue>) {
    return select<SVGGElement, unknown>(bars.elRef.nativeElement).selectAll<
      SVGTextElement,
      BarDatum<TOrdinalValue>
    >(`.${bars.class.label}`);
  }
}
