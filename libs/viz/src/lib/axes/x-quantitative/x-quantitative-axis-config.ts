import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { ContinuousValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import {
  VicQuantitativeAxisConfig,
  VicQuantitativeAxisOptions,
  mixinQuantitativeAxisConfig,
} from '../quantitative/quantitative-axis-config';
import { QuantitativeTicks } from '../ticks/ticks';
import {
  XAxisConfig,
  XAxisOptions,
  mixinXAxisConfig,
} from '../x/x-axis-config';

type XyAxisConfigType<T extends ContinuousValue> = AbstractConstructor<
  XyAxisConfig<T, QuantitativeTicks<T>>
>;

const AbstractXQuantitativeAxis = mixinXAxisConfig<
  ContinuousValue,
  QuantitativeTicks<ContinuousValue>,
  XyAxisConfigType<ContinuousValue>
>(
  mixinQuantitativeAxisConfig<
    ContinuousValue,
    XyAxisConfigType<ContinuousValue>
  >(XyAxisConfig)
);

/**
 * Types only: re-types the composed class per `Tick` so it does not keep the `ContinuousValue`
 * instantiation the mixins were applied with above.
 */
const GenericXQuantitativeAxisConfig =
  AbstractXQuantitativeAxis as unknown as abstract new <
    Tick extends ContinuousValue,
  >(
    ...args: ConstructorParameters<typeof AbstractXQuantitativeAxis>
  ) => XAxisConfig<Tick, QuantitativeTicks<Tick>> &
    VicQuantitativeAxisConfig<Tick>;

export class VicXQuantitativeAxisConfig<
  Tick extends ContinuousValue,
> extends GenericXQuantitativeAxisConfig<Tick> {
  constructor(options: XAxisOptions & VicQuantitativeAxisOptions<Tick>) {
    super(options);
  }
}
