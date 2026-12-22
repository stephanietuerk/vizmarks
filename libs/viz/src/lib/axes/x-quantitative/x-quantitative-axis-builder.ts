import { Injectable } from '@angular/core';
import { ContinuousValue } from '../../core/types/values';
import { XyAxisBaseBuilder } from '../base/config/xy-axis-builder';
import { VicXQuantitativeAxisConfig } from '../quantitative/quantitative-axis-config';
import { XAxisSide } from '../side/axis-side';
import { QuantitativeTicksBuilder } from '../ticks/ticks-builder';

const TICKS_DEFAULT = {
  _format: ',.1f',
};

@Injectable()
export class VicXQuantitativeAxisConfigBuilder<
  Tick extends ContinuousValue,
> extends XyAxisBaseBuilder<QuantitativeTicksBuilder<Tick>> {
  private _side: XAxisSide = 'bottom';

  constructor() {
    super(() => new QuantitativeTicksBuilder<Tick>(TICKS_DEFAULT));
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

  getConfig(): VicXQuantitativeAxisConfig<Tick> {
    return {
      kind: 'quantitative',
      side: this._side,
      marksClass: 'vic-axis-x-quantitative',
      mixBlendMode: this._mixBlendMode,
      baseline: this.baselineBuilder._build('quantitative'),
      grid: this.gridBuilder?._build('quantitative'),
      label: this.labelBuilder?._build('x'),
      ticks: this.ticksBuilder._build('x'),
    };
  }
}
