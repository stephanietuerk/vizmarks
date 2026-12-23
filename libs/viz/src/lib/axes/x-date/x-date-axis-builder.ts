import { Injectable } from '@angular/core';
import { XyAxisBaseBuilder } from '../base/config/xy-axis-builder';
import { VicXDateAxisConfig } from '../date/date-axis-config';
import { XAxisSide } from '../side/axis-side';
import { DateTicksBuilder } from '../ticks/ticks-builder';

@Injectable()
export class VicXDateAxisConfigBuilder extends XyAxisBaseBuilder<DateTicksBuilder> {
  private _side: XAxisSide = 'bottom';

  constructor() {
    super(() => new DateTicksBuilder({}));
  }

  /**
   * OPTIONAL. Specifies the location of the axis on the chart.
   *
   * @param value - The side of the chart where the axis will be placed, or `null` to restore the default.
   *
   * If not called, the default value is `bottom`.
   */
  side(value: XAxisSide | null): this {
    this._side = value ?? 'bottom';
    return this;
  }

  getConfig(): VicXDateAxisConfig {
    return {
      kind: 'date',
      side: this._side,
      marksClass: 'vic-axis-x-date',
      mixBlendMode: this._mixBlendMode,
      baseline: this.baselineBuilder._build('date'),
      grid: this.gridBuilder?._build('date'),
      label: this.labelBuilder?._build('x'),
      ticks: this.ticksBuilder._build('x'),
    };
  }
}
