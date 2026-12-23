import { Injectable } from '@angular/core';
import { XyAxisBaseBuilder } from '../base/config/xy-axis-builder';
import { VicYDateAxisConfig } from '../date/date-axis-config';
import { YAxisSide } from '../side/axis-side';
import { DateTicksBuilder } from '../ticks/ticks-builder';

@Injectable()
export class VicYDateAxisConfigBuilder extends XyAxisBaseBuilder<DateTicksBuilder> {
  private _side: YAxisSide = 'left';

  constructor() {
    super(() => new DateTicksBuilder({}));
  }

  /**
   * OPTIONAL. Specifies the location of the axis on the chart.
   *
   * @param value - The side of the chart where the axis will be placed, or `null` to restore the default.
   *
   * If not called, the default value is `left`.
   */
  side(value: YAxisSide | null): this {
    this._side = value ?? 'left';
    return this;
  }

  getConfig(): VicYDateAxisConfig {
    return {
      kind: 'date',
      side: this._side,
      marksClass: 'vic-axis-y-date',
      mixBlendMode: this._mixBlendMode,
      baseline: this.baselineBuilder._build('date'),
      grid: this.gridBuilder?._build('date'),
      label: this.labelBuilder?._build('y'),
      ticks: this.ticksBuilder._build('y'),
    };
  }
}
