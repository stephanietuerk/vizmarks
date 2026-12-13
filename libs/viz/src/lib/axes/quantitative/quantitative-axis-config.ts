import { safeAssign } from 'vizmarks-app-kit';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { ContinuousValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { XyAxisBaseOptions } from '../base/config/xy-axis-options';
import { QuantitativeTicks } from '../ticks/ticks';
import { QuantitativeTicksOptions } from '../ticks/ticks-options';

export interface VicQuantitativeAxisOptions<
  Tick extends ContinuousValue,
> extends XyAxisBaseOptions {
  ticks: QuantitativeTicksOptions<Tick>;
}

export function mixinQuantitativeAxisConfig<
  Tick extends ContinuousValue,
  T extends AbstractConstructor<XyAxisConfig<Tick, QuantitativeTicks<Tick>>>,
>(Base: T) {
  abstract class Mixin
    extends Base
    implements VicQuantitativeAxisOptions<Tick>
  {
    // TypeScript requires a mixin class constructor to take a single `...args: any[]` parameter.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args);
      if (args.length > 0) {
        safeAssign(this, args[0]);
      }
    }
  }
  return Mixin;
}

const QuantitativeAxisConfigBase = mixinQuantitativeAxisConfig(XyAxisConfig);

/**
 * A mixin applied once at module level has its type parameters fixed to their constraints, and
 * those leak into every subclass (here `ticks` would gain `QuantitativeTicks<ContinuousValue>`).
 * Typing the composed class per `Tick` lets a subclass's own `Tick` flow through. Types only: the
 * runtime class is unchanged.
 */
const GenericQuantitativeAxisConfig =
  QuantitativeAxisConfigBase as unknown as abstract new <
    Tick extends ContinuousValue,
  >(
    ...args: ConstructorParameters<typeof QuantitativeAxisConfigBase>
  ) => InstanceType<
    ReturnType<
      typeof mixinQuantitativeAxisConfig<
        Tick,
        AbstractConstructor<XyAxisConfig<Tick, QuantitativeTicks<Tick>>>
      >
    >
  >;

export abstract class VicQuantitativeAxisConfig<
  Tick extends ContinuousValue,
> extends GenericQuantitativeAxisConfig<Tick> {}
