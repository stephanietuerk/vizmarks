import { safeAssign } from 'vizmarks-app-kit';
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
  YAxisConfig,
  YAxisOptions,
  mixinYAxisConfig,
} from '../y/y-axis-config';

type XyAxisConfigType<T extends ContinuousValue> = AbstractConstructor<
  XyAxisConfig<T, QuantitativeTicks<T>>
>;

const AbstractYQuantitative = mixinYAxisConfig<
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
const GenericYQuantitativeAxisConfig =
  AbstractYQuantitative as unknown as abstract new <
    Tick extends ContinuousValue,
  >(
    ...args: ConstructorParameters<typeof AbstractYQuantitative>
  ) => YAxisConfig<Tick, QuantitativeTicks<Tick>> &
    VicQuantitativeAxisConfig<Tick>;

export class VicYQuantitativeAxisConfig<
  Tick extends ContinuousValue,
> extends GenericYQuantitativeAxisConfig<Tick> {
  constructor(options: YAxisOptions & VicQuantitativeAxisOptions<Tick>) {
    super();
    safeAssign(this, options);
  }
}
