import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import {
  VicOrdinalAxisConfig,
  VicOrdinalAxisOptions,
  mixinOrdinalAxisConfig,
} from '../ordinal/ordinal-axis-config';
import { Ticks } from '../ticks/ticks';
import {
  YAxisConfig,
  YAxisOptions,
  mixinYAxisConfig,
} from '../y/y-axis-config';

type XyAxisConfigType<T extends DataValue> = AbstractConstructor<
  XyAxisConfig<T, Ticks<T>>
>;

const AbstractYOrdinalAxis = mixinYAxisConfig<
  DataValue,
  Ticks<DataValue>,
  XyAxisConfigType<DataValue>
>(mixinOrdinalAxisConfig<DataValue, XyAxisConfigType<DataValue>>(XyAxisConfig));

/**
 * Types only: re-types the composed class per `Tick` so it does not keep the `DataValue`
 * instantiation the mixins were applied with above.
 */
const GenericYOrdinalAxisConfig =
  AbstractYOrdinalAxis as unknown as abstract new <Tick extends DataValue>(
    ...args: ConstructorParameters<typeof AbstractYOrdinalAxis>
  ) => YAxisConfig<Tick, Ticks<Tick>> & VicOrdinalAxisConfig<Tick>;

export class VicYOrdinalAxisConfig<
  Tick extends DataValue,
> extends GenericYOrdinalAxisConfig<Tick> {
  constructor(options: YAxisOptions & VicOrdinalAxisOptions<Tick>) {
    super();
    safeAssign(this, options);
  }
}
