import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { XyAxisBaseOptions } from '../base/config/xy-axis-options';
import { Ticks } from '../ticks/ticks';

export interface YAxisOptions extends XyAxisBaseOptions {
  /**
   * The side of the chart on which the axis will be placed.
   */
  side: 'left' | 'right';
}

export function mixinYAxisConfig<
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
  T extends AbstractConstructor<XyAxisConfig<Tick, TicksConfig>>,
>(Base: T) {
  abstract class Mixin extends Base implements YAxisOptions {
    side: 'left' | 'right';

    // TypeScript requires a mixin class constructor to take a single `...args: any[]` parameter.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args);
      safeAssign(this, args[0]);
      this.side = this.side ?? 'left';
    }

    getNumTicksBySpacing(
      spacing: number,
      dimensions: {
        height: number;
        width: number;
      }
    ): number {
      const d3SuggestedDefault = dimensions.height / spacing;
      return this.getValidatedNumTicks(d3SuggestedDefault);
    }
  }
  return Mixin;
}

const YAxisConfigBase = mixinYAxisConfig(XyAxisConfig);

/**
 * A mixin applied once at module level has its type parameters fixed to their constraints, and
 * those leak into every subclass (here `ticks` would gain `Ticks<DataValue>`). Typing the composed
 * class per `Tick` lets a subclass's own `Tick` flow through. Types only: the runtime class is unchanged.
 */
const GenericYAxisConfig = YAxisConfigBase as unknown as abstract new <
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
>(
  ...args: ConstructorParameters<typeof YAxisConfigBase>
) => InstanceType<
  ReturnType<
    typeof mixinYAxisConfig<
      Tick,
      TicksConfig,
      AbstractConstructor<XyAxisConfig<Tick, TicksConfig>>
    >
  >
>;

export class YAxisConfig<
  Tick extends DataValue,
  TicksConfig extends Ticks<Tick>,
> extends GenericYAxisConfig<Tick, TicksConfig> {}
