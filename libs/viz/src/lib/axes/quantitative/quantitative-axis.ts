import { AxisTimeInterval, format, formatSpecifier, utcFormat } from 'd3';
import { AbstractConstructor } from '../../core/common-behaviors/constructor';
import { PositionScale } from '../../core/types/scale';
import { ContinuousValue } from '../../core/types/values';
import { XyAxis } from '../base/xy-axis-base';
import { getAxisPlacement } from '../side/axis-side';
import { QuantitativeTicks } from '../ticks/ticks';
import { VicQuantitativeAxisConfig as QuantitativeAxisConfig } from './quantitative-axis-config';

export function quantitativeAxisMixin<
  Tick extends ContinuousValue,
  T extends AbstractConstructor<XyAxis<Tick, QuantitativeTicks<Tick>>>,
>(Base: T) {
  abstract class Mixin extends Base {
    override config: QuantitativeAxisConfig<Tick>;

    override getScaleMismatch(
      scale: PositionScale<Tick>,
      dimension: 'x' | 'y'
    ): string | null {
      return scale.bandwidth !== undefined
        ? `The quantitative ${dimension} axis was given an ordinal scale. The axis must match the marks' ${dimension} dimension: use an ordinal ${dimension} axis, or give the marks a quantitative ${dimension} dimension.`
        : null;
    }

    setTicks(tickFormat: string | ((value: Tick) => string)): void {
      if (this.config.ticks.values) {
        this.setSpecifiedTickValues(tickFormat);
      } else {
        this.setUnspecifiedTickValues(tickFormat);
      }
    }

    setSpecifiedTickValues(
      tickFormat: string | ((value: Tick) => string)
    ): void {
      const validTickValues = this.getValidTickValues();
      this.axis.tickValues(validTickValues);
      this.axis.tickFormat((d) => this.formatTick(d, tickFormat));
    }

    formatTick(
      d: Tick,
      tickFormat: string | ((value: Tick) => string)
    ): string {
      if (typeof tickFormat === 'function') {
        return tickFormat(d);
      }
      return d instanceof Date
        ? utcFormat(tickFormat)(d)
        : format(tickFormat)(d);
    }

    getValidTickValues(): Tick[] {
      const domain = this.scale.domain();
      const validValues: Tick[] = [];
      this.config.ticks.values.forEach((value) => {
        if (domain[0] <= value && value <= domain[1]) {
          validValues.push(value);
        }
      });
      return validValues;
    }

    setUnspecifiedTickValues(
      tickFormat: string | ((value: Tick) => string)
    ): void {
      const validNumTicks = this.getSuggestedNumTicks(tickFormat);
      this.axis.ticks(validNumTicks);
      this.axis.tickFormat((d) => this.formatTick(d, tickFormat));
    }

    getSuggestedNumTicks(
      tickFormat: string | ((value: Tick) => string)
    ): number | AxisTimeInterval {
      let numSuggestedTicks = this.getNumTicks();
      if (
        typeof tickFormat === 'string' &&
        typeof numSuggestedTicks === 'number'
      ) {
        numSuggestedTicks = Math.round(numSuggestedTicks);

        if (this.scale.domain()[0] instanceof Date) {
          const maxTicks = this.getMaxTicksForDateFormat(tickFormat);
          return maxTicks === null
            ? numSuggestedTicks
            : Math.min(numSuggestedTicks, maxTicks);
        }
        if (tickFormat.includes('.')) {
          return this.getValidNumTicksForNumberFormatString(
            numSuggestedTicks,
            tickFormat
          );
        }
        return numSuggestedTicks;
      } else {
        return numSuggestedTicks;
      }
    }

    getLength(): number {
      return getAxisPlacement(this.config.side).dimension === 'x'
        ? this.layout.configuredWidth()
        : this.layout.configuredHeight();
    }

    getNumTicks(): number | AxisTimeInterval {
      return (
        this.config.ticks.count ||
        Math.max(1, Math.floor(this.getLength() / this.config.ticks.spacing))
      );
    }

    getValidNumTicksForNumberFormatString(
      numTicks: number,
      tickFormat: string
    ): number {
      const { type, precision } = formatSpecifier(tickFormat);
      // For all other types, the precision is a number of significant digits or is ignored.
      if (type !== 'f' && type !== '%') {
        return numTicks;
      }
      const numDecimalPlaces = type === '%' ? precision + 2 : precision;
      const [start, end] = this.scale.domain();
      const range = Number(end) - Number(start);
      const minStep = Math.pow(10, -1 * numDecimalPlaces);
      const rawCount = range / minStep;
      const numValidTicks = Math.max(1, Math.round(rawCount));
      if (numTicks < numValidTicks) {
        return numTicks;
      } else {
        return numValidTicks;
      }
    }

    getMaxTicksForDateFormat(tickFormat: string): number | null {
      const [startDate, endDate] = this.scale.domain();
      if (!(startDate instanceof Date) || !(endDate instanceof Date)) {
        return null;
      }

      // Year-only formatters: %Y, %y
      if (tickFormat === '%Y' || tickFormat === '%y') {
        const startYear = startDate.getUTCFullYear();
        const endYear = endDate.getUTCFullYear();
        return endYear - startYear + 1;
      }

      // Quarter formatter: %Y Q%q
      if (tickFormat === '%Y Q%q') {
        const startYear = startDate.getUTCFullYear();
        const startQuarter = Math.floor(startDate.getUTCMonth() / 3);
        const endYear = endDate.getUTCFullYear();
        const endQuarter = Math.floor(endDate.getUTCMonth() / 3);

        return (endYear - startYear) * 4 + (endQuarter - startQuarter) + 1;
      }

      // Month-year formatters: %B %Y, %b %Y
      if (tickFormat === '%B %Y' || tickFormat === '%b %Y') {
        const startYear = startDate.getUTCFullYear();
        const startMonth = startDate.getUTCMonth();
        const endYear = endDate.getUTCFullYear();
        const endMonth = endDate.getUTCMonth();

        return (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
      }

      // Full date formatters: %B %d, %Y
      if (
        tickFormat === '%B %d, %Y' ||
        tickFormat === '%m/%d/%Y' ||
        tickFormat === '%Y-%m-%d'
      ) {
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        return daysDiff + 1;
      }

      // Additional common time formatters for completeness

      // Month formatters: %B (full month), %b (abbreviated), %m (numeric)
      if (tickFormat === '%B' || tickFormat === '%b' || tickFormat === '%m') {
        const startYear = startDate.getUTCFullYear();
        const startMonth = startDate.getUTCMonth();
        const endYear = endDate.getUTCFullYear();
        const endMonth = endDate.getUTCMonth();

        return (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
      }

      // Day formatters: %d (day of month), %e (day of month with space), %j (day of year)
      if (tickFormat === '%d' || tickFormat === '%e' || tickFormat === '%j') {
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        return daysDiff + 1;
      }

      // Week formatters: %U, %W (week of year)
      if (tickFormat === '%U' || tickFormat === '%W') {
        const timeDiff = endDate.getTime() - startDate.getTime();
        const weeksDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24 * 7));
        return weeksDiff + 1;
      }

      // For composite formats or unrecognized formats, return null to use default logic
      return null;
    }
  }

  return Mixin;
}
