import { Directive } from '@angular/core';
import { Axis } from 'd3';
import { PositionScale } from '../../core/types/scale';
import { XyAxis } from '../base/xy-axis-base';
import { AxisSide, getAxisLength } from '../side/axis-side';
import { formatTick, TickFormat } from '../ticks/format-tick';
import { VicDateAxisConfig } from './date-axis-config';
import { getDateTickCount } from './date-tick-count';

/** A base directive for axes that show a scale of dates. */
@Directive()
export abstract class DateAxis<Side extends AxisSide> extends XyAxis<
  Date,
  VicDateAxisConfig<Side>
> {
  /**
   * Sets the ticks, and their labels if the config has a format. Without a format, D3 asks the
   *  scale for its format, which chooses the format of each label from the interval between ticks.
   */
  protected override setTicks(
    axis: Axis<Date>,
    format: TickFormat<Date> | undefined,
    scale: PositionScale<Date>
  ): void {
    const { side, ticks } = this.config;
    const domain = scale.domain();
    if (ticks.values) {
      const [start, end] = domain;
      axis.tickValues(ticks.values.filter((v) => start <= v && v <= end));
    } else {
      axis.ticks(
        getDateTickCount(
          ticks,
          getAxisLength(side, this.layout),
          format,
          domain
        )
      );
    }
    if (format) axis.tickFormat((d) => formatTick(d, format));
  }
}
