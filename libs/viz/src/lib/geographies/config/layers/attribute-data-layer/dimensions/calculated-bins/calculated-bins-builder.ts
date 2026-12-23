import { InterpolatorFactory } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';

export abstract class CalculatedBinsAttributeDataDimensionBuilder<
  Datum,
> extends AttributeDataDimensionBuilder<Datum, NumberValue> {
  protected _formatSpecifier: string | undefined;
  protected _interpolator: InterpolatorFactory<string, string>;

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
  interpolator(interpolator: InterpolatorFactory<string, string>): this {
    this._interpolator = interpolator;
    return this;
  }
}
