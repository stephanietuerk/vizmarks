import { Directive } from '@angular/core';
import { Axis } from 'd3';
import { DataValue } from '../../core/types/values';
import { XyAxis } from '../base/xy-axis-base';
import { AxisSide } from '../side/axis-side';
import { formatTick, TickFormat } from '../ticks/format-tick';
import { VicCategoricalAxisConfig } from './categorical-axis-config';

/** A base directive for axes that show a band or point scale. */
@Directive()
export abstract class CategoricalAxis<
  Tick extends DataValue,
  Side extends AxisSide,
> extends XyAxis<Tick, VicCategoricalAxisConfig<Tick, Side>> {
  protected override setTicks(
    axis: Axis<Tick>,
    format: TickFormat<Tick> | undefined
  ): void {
    if (!format) return;
    axis.tickFormat((d) => formatTick(d, format));
  }
}
