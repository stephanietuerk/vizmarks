import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { DataValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import {
  VicOrdinalAxisConfig,
  VicOrdinalAxisOptions,
  mixinOrdinalAxisConfig,
} from '../ordinal/ordinal-axis-config';
import { Ticks } from '../ticks/ticks';
import {
  XAxisConfig,
  XAxisOptions,
  mixinXAxisConfig,
} from '../x/x-axis-config';

type XyAxisConfigType<T extends DataValue> = AbstractConstructor<
  XyAxisConfig<T, Ticks<T>>
>;

const AbstractXOrdinalAxis = mixinXAxisConfig<
  DataValue,
  Ticks<DataValue>,
  XyAxisConfigType<DataValue>
>(mixinOrdinalAxisConfig<DataValue, XyAxisConfigType<DataValue>>(XyAxisConfig));

/**
 * Types only: re-types the composed class per `Tick` so it does not keep the `DataValue`
 * instantiation the mixins were applied with above.
 */
const GenericXOrdinalAxisConfig =
  AbstractXOrdinalAxis as unknown as abstract new <Tick extends DataValue>(
    ...args: ConstructorParameters<typeof AbstractXOrdinalAxis>
  ) => XAxisConfig<Tick, Ticks<Tick>> & VicOrdinalAxisConfig<Tick>;

export class VicXOrdinalAxisConfig<
  Tick extends DataValue,
> extends GenericXOrdinalAxisConfig<Tick> {
  constructor(options: XAxisOptions & VicOrdinalAxisOptions<Tick>) {
    super(options);
  }
}
