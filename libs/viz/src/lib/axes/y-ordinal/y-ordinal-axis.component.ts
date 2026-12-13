import {
  Component,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { DataValue } from '../../core/types/values';
import { XyAxis } from '../base/xy-axis-base';
import { ordinalAxisMixin } from '../ordinal/ordinal-axis';
import { Ticks } from '../ticks/ticks';
import { yAxisMixin } from '../y/y-axis';

const YOrdinalAxisBase = yAxisMixin(
  ordinalAxisMixin(XyAxis<DataValue, Ticks<DataValue>>)
);

type XyAxisType<T extends DataValue> = AbstractConstructor<XyAxis<T, Ticks<T>>>;

/**
 * Types only: the mixins above are applied once, with `DataValue`. Re-typing the composed
 * class per `Tick` lets the component accept a config of any ordinal tick type
 * (`string`, `number`, `Date`, ...) instead of only `DataValue`.
 */
const YOrdinalAxis = YOrdinalAxisBase as unknown as abstract new <
  Tick extends DataValue,
>() => InstanceType<
  ReturnType<typeof yAxisMixin<Tick, Ticks<Tick>, XyAxisType<Tick>>>
> &
  InstanceType<ReturnType<typeof ordinalAxisMixin<Tick, XyAxisType<Tick>>>>;

@Component({
  selector: '[vic-y-ordinal-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-ordinal .vic-axis-label {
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
export class YOrdinalAxisComponent<
  Tick extends DataValue = DataValue,
> extends YOrdinalAxis<Tick> {}
