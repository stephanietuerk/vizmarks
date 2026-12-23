import { Directive } from '@angular/core';
import { Axis } from 'd3';
import { PositionScale } from '../../core/types/scale';
import { XyAxis } from '../base/xy-axis-base';
import { AxisSide } from '../side/axis-side';
import { getAxisLength } from '../ticks/count-for-length';
import { formatTick, TickFormat } from '../ticks/format-tick';
import { VicQuantitativeAxisConfig } from './quantitative-axis-config';
import { getTickCount } from './tick-count';

/** A base directive for axes that show a quantitative scale. */
@Directive()
export abstract class QuantitativeAxis<
  Tick extends number,
  Side extends AxisSide,
> extends XyAxis<Tick, VicQuantitativeAxisConfig<Tick, Side>> {
  /** Sets the ticks only if the config has a format. Without one, D3 chooses the ticks. */
  protected override setTicks(
    axis: Axis<Tick>,
    format: TickFormat<Tick> | undefined,
    scale: PositionScale<Tick>
  ): void {
    if (!format) return;
    const { ticks } = this.config;
    const domain = scale.domain();
    if (ticks.values) {
      const [start, end] = domain;
      axis.tickValues(ticks.values.filter((v) => start <= v && v <= end));
    } else {
      axis.ticks(getTickCount(ticks, getAxisLength(scale), format, domain));
    }
    axis.tickFormat((d) => formatTick(d, format));
  }
}
