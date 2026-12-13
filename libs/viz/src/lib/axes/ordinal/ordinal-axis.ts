import { format, utcFormat } from 'd3';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { PositionScale } from '../../core/types/scale';
import { DataValue } from '../../core/types/values';
import { XyAxis } from '../base/xy-axis-base';
import { Ticks } from '../ticks/ticks';
import { VicOrdinalAxisConfig as OrdinalAxisConfig } from './ordinal-axis-config';

export function ordinalAxisMixin<
  Tick extends DataValue,
  T extends AbstractConstructor<XyAxis<Tick, Ticks<Tick>>>,
>(Base: T) {
  abstract class Mixin extends Base {
    override config: OrdinalAxisConfig<Tick>;

    override getScaleMismatch(
      scale: PositionScale<Tick>,
      dimension: 'x' | 'y'
    ): string | null {
      return scale.bandwidth === undefined
        ? `The ordinal ${dimension} axis was given a quantitative scale. The axis must match the marks' ${dimension} dimension: use a quantitative ${dimension} axis, or give the marks an ordinal ${dimension} dimension.`
        : null;
    }

    setTicks(tickFormat: string | ((value: Tick) => string)): void {
      this.axis.tickFormat((d) => {
        if (typeof tickFormat === 'function') {
          return tickFormat(d);
        }
        // D3 types number formatters for numbers only, but they also accept strings.
        return d instanceof Date
          ? utcFormat(tickFormat)(d)
          : format(tickFormat)(d as number);
      });
    }
  }

  return Mixin;
}
