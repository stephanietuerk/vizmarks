import { safeAssign } from 'vizmarks-app-kit';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { DataValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { XyAxisBaseOptions } from '../base/config/xy-axis-options';
import { Ticks } from '../ticks/ticks';
import { TicksOptions } from '../ticks/ticks-options';

export interface VicOrdinalAxisOptions<
  Tick extends DataValue,
> extends XyAxisBaseOptions {
  ticks: TicksOptions<Tick>;
}

export function mixinOrdinalAxisConfig<
  Tick extends DataValue,
  T extends AbstractConstructor<XyAxisConfig<Tick, Ticks<Tick>>>,
>(Base: T) {
  abstract class Mixin extends Base implements VicOrdinalAxisOptions<Tick> {
    // TypeScript requires a mixin class constructor to take a single `...args: any[]` parameter.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args);
      safeAssign(this, args[0]);
    }
  }
  return Mixin;
}

const OrdinalAxisConfigBase = mixinOrdinalAxisConfig(XyAxisConfig);

/**
 * A mixin applied once at module level has its type parameters fixed to their constraints, and
 * those leak into every subclass (here `ticks` would gain `Ticks<DataValue>`). Typing the composed
 * class per `Tick` lets a subclass's own `Tick` flow through. Types only: the runtime class is unchanged.
 */
const GenericOrdinalAxisConfig =
  OrdinalAxisConfigBase as unknown as abstract new <Tick extends DataValue>(
    ...args: ConstructorParameters<typeof OrdinalAxisConfigBase>
  ) => InstanceType<
    ReturnType<
      typeof mixinOrdinalAxisConfig<
        Tick,
        AbstractConstructor<XyAxisConfig<Tick, Ticks<Tick>>>
      >
    >
  >;

export abstract class VicOrdinalAxisConfig<
  Tick extends DataValue,
> extends GenericOrdinalAxisConfig<Tick> {}
