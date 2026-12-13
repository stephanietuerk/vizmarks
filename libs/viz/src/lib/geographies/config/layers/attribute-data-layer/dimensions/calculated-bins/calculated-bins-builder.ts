import { InterpolatorFactory } from 'd3';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';

export abstract class CalculatedBinsAttributeDataDimensionBuilder<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimensionBuilder<Datum, number, RangeValue> {
  protected _formatSpecifier: string;
  protected _interpolator: InterpolatorFactory<RangeValue, RangeValue>;

  /**
   * OPTIONAL. Sets a format specifier that will be applied to the value of this dimension using D3 format for display purposes.
   *
   * For example, this will format data values shown in a tooltip
   */
  formatSpecifier(formatSpecifier: string): this {
    this._formatSpecifier = formatSpecifier;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to create a new range for the attribute data scale if there are fewer values in the range than there are bins.
   *
   * @default interpolateLab
   */
  interpolator(
    interpolator: InterpolatorFactory<RangeValue, RangeValue>
  ): this {
    this._interpolator = interpolator;
    return this;
  }
}
