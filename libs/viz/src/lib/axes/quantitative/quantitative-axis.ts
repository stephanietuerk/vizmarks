import { Directive } from '@angular/core';
import { Axis } from 'd3';
import { PositionScale } from '../../core/types/scale';
import { ContinuousValue } from '../../core/types/values';
import { XyAxis } from '../base/xy-axis-base';
import { AxisSide, getAxisPlacement } from '../side/axis-side';
import { formatTick, TickFormat } from '../ticks/format-tick';
import { VicQuantitativeAxisConfig } from './quantitative-axis-config';
import { getTickCount } from './tick-count';

/** A base directive for axes that show a number or date scale. */
@Directive()
export abstract class QuantitativeAxis<
  Tick extends ContinuousValue,
  Side extends AxisSide,
> extends XyAxis<Tick, VicQuantitativeAxisConfig<Tick, Side>> {
  protected override setTicks(
    axis: Axis<Tick>,
    format: TickFormat<Tick>,
    scale: PositionScale<Tick>
  ): void {
    const { ticks } = this.config;
    const domain = scale.domain();
    if (ticks.values) {
      const [start, end] = domain;
      axis.tickValues(ticks.values.filter((v) => start <= v && v <= end));
    } else {
      axis.ticks(getTickCount(ticks, this.getLength(), format, domain));
    }
    axis.tickFormat((d) => formatTick(d, format));
  }

  private getLength(): number {
    return getAxisPlacement(this.config.side).dimension === 'x'
      ? (this.layout.configuredWidth() ?? 0)
      : (this.layout.configuredHeight() ?? 0);
  }
}
