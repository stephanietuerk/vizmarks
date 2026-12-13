import {
  Component,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import { ContinuousValue } from '../../core';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { XyAxis } from '../base/xy-axis-base';
import { quantitativeAxisMixin } from '../quantitative/quantitative-axis';
import { QuantitativeTicks, Ticks } from '../ticks/ticks';
import { yAxisMixin } from '../y/y-axis';

type XyAxisType<T extends ContinuousValue> = AbstractConstructor<
  XyAxis<T, QuantitativeTicks<T>>
>;

const YQuantitativeAxisBase = yAxisMixin<
  ContinuousValue,
  Ticks<ContinuousValue>,
  XyAxisType<ContinuousValue>
>(quantitativeAxisMixin<ContinuousValue, XyAxisType<ContinuousValue>>(XyAxis));

/**
 * Types only: the mixins above are applied once, with `ContinuousValue`. Re-typing the composed
 * class per `Tick` lets the component accept a config of any quantitative tick type
 * (`number`, `Date`, ...) instead of only `ContinuousValue`.
 */
const YQuantitativeAxis = YQuantitativeAxisBase as unknown as abstract new <
  Tick extends ContinuousValue,
>() => InstanceType<
  ReturnType<typeof yAxisMixin<Tick, QuantitativeTicks<Tick>, XyAxisType<Tick>>>
> &
  InstanceType<
    ReturnType<typeof quantitativeAxisMixin<Tick, XyAxisType<Tick>>>
  >;

@Component({
  selector: '[vic-y-quantitative-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-quantitative .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],

  inputs: ['config'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    '[class]': 'config.marksClass',
    class: 'vic-axis',
    '[style.mix-blend-mode]': 'config.mixBlendMode',
    '[attr.transform]': 'translate',
  },
})
export class YQuantitativeAxisComponent<
  Tick extends ContinuousValue = ContinuousValue,
> extends YQuantitativeAxis<Tick> {}
