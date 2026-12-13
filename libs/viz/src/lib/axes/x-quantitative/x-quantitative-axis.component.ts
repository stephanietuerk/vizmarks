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
import { xAxisMixin } from '../x/x-axis';

type XyAxisType<T extends ContinuousValue> = AbstractConstructor<
  XyAxis<T, QuantitativeTicks<T>>
>;

const XQuantitativeAxisBase = xAxisMixin<
  ContinuousValue,
  Ticks<ContinuousValue>,
  XyAxisType<ContinuousValue>
>(quantitativeAxisMixin<ContinuousValue, XyAxisType<ContinuousValue>>(XyAxis));

/**
 * Types only: the mixins above are applied once, with `ContinuousValue`. Re-typing the composed
 * class per `Tick` lets the component accept a config of any quantitative tick type
 * (`number`, `Date`, ...) instead of only `ContinuousValue`.
 */
const XQuantitativeAxis = XQuantitativeAxisBase as unknown as abstract new <
  Tick extends ContinuousValue,
>() => InstanceType<
  ReturnType<typeof xAxisMixin<Tick, QuantitativeTicks<Tick>, XyAxisType<Tick>>>
> &
  InstanceType<
    ReturnType<typeof quantitativeAxisMixin<Tick, XyAxisType<Tick>>>
  >;

@Component({
  selector: '[vic-x-quantitative-axis]',
  template: '',
  styles: [
    `
      .vic-axis-x-quantitative .vic-axis-label {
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
export class XQuantitativeAxisComponent<
  Tick extends ContinuousValue = ContinuousValue,
> extends XQuantitativeAxis<Tick> {}
