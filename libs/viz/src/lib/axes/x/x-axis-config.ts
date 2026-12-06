import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { XyAxisBaseOptions } from '../base/config/xy-axis-options';
import { Ticks } from '../ticks/ticks';

export interface XAxisOptions extends XyAxisBaseOptions {
  /**
   * The side of the chart on which the axis will be placed.
   */
  side: 'top' | 'bottom';
}

export function mixinXAxisConfig<
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
  T extends AbstractConstructor<XyAxisConfig<Tick, TicksConfig>>,
>(Base: T) {
  abstract class Mixin extends Base {
    side: 'top' | 'bottom';

    // TypeScript requires a mixin class constructor to take a single `...args: any[]` parameter.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args);
      if (args.length > 0) {
        safeAssign(this, args[0]);
      }
    }

    getNumTicksBySpacing(
      spacing: number,
      dimensions: {
        height: number;
        width: number;
      }
    ): number {
      const d3SuggestedDefault = dimensions.width / spacing;
      return this.getValidatedNumTicks(d3SuggestedDefault);
    }
  }
  return Mixin;
}

const XAxisConfigBase = mixinXAxisConfig(XyAxisConfig);

/**
 * A mixin applied once at module level has its type parameters fixed to their constraints, and
 * those leak into every subclass (here `ticks` would gain `Ticks<DataValue>`). Typing the composed
 * class per `Tick` lets a subclass's own `Tick` flow through. Types only: the runtime class is unchanged.
 */
const GenericXAxisConfig = XAxisConfigBase as unknown as abstract new <
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
>(
  ...args: ConstructorParameters<typeof XAxisConfigBase>
) => InstanceType<
  ReturnType<
    typeof mixinXAxisConfig<
      Tick,
      TicksConfig,
      AbstractConstructor<XyAxisConfig<Tick, TicksConfig>>
    >
  >
>;

export class XAxisConfig<
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
> extends GenericXAxisConfig<Tick, TicksConfig> {}
