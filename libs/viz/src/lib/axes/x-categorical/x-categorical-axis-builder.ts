import { Injectable } from '@angular/core';
import { DataValue } from '../../core/types/values';
import { XyAxisBaseBuilder } from '../base/config/xy-axis-builder';
import { VicXCategoricalAxisConfig } from '../categorical/categorical-axis-config';
import { XAxisSide } from '../side/axis-side';
import { TicksBuilder } from '../ticks/ticks-builder';

const TICKS_DEFAULT = {
  _sizeOuter: 0,
};

@Injectable()
export class VicXCategoricalAxisConfigBuilder<
  Tick extends DataValue,
> extends XyAxisBaseBuilder<TicksBuilder<Tick>> {
  private _side: XAxisSide = 'bottom';

  constructor() {
    super(() => new TicksBuilder<Tick>(TICKS_DEFAULT));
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

  getConfig(): VicXCategoricalAxisConfig<Tick> {
    return {
      kind: 'categorical',
      side: this._side,
      marksClass: 'vic-axis-x-categorical',
      mixBlendMode: this._mixBlendMode,
      baseline: this.baselineBuilder._build('categorical'),
      grid: this.gridBuilder?._build('categorical'),
      label: this.labelBuilder?._build('x'),
      ticks: this.ticksBuilder._build('x'),
    };
  }
}
