import { safeAssign } from 'vizmarks-app-kit';
import { interpolateLab, InterpolatorFactory, scaleThreshold } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';
import {
  CustomBreaksBinsSpec,
  CustomBreaksScaleFactory,
} from './custom-breaks-bins-spec';

const DEFAULT = {
  _interpolator: interpolateLab,
  _nullColor: 'whitesmoke',
  _range: ['white', 'slategray'],
  _scale: scaleThreshold,
};

export class CustomBreaksBinsAttributeDataDimensionBuilder<
  Datum,
> extends AttributeDataDimensionBuilder<Datum, NumberValue> {
  private _breakValues: number[] | undefined;
  private _formatSpecifier: string | undefined;
  private _interpolator: InterpolatorFactory<string, string>;
  private _scale: CustomBreaksScaleFactory;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * REQUIRED. An array of values to specify bin ranges. This array should include both the lowest and highest values and must have at least two values.
   *
   * An array of [0, 2, 5, 10, 50] will create bins [0, 2], [2, 5], [5, 10], [10, 50].
   *
   * Values should be in ascending order.
   *
   * Values below the first value will be colored with the color for the first bin. Values above the last value will be colored with the color for the last bin. 
   * 
   * In this sense, the first and last values are primarily used for 
   in a legend, should one be displayed. 
   *
   *In order for the legend to be accurate, users should ensure that the first and last values are the minimum and maximum values in the data.
   */
  breakValues(breakValues: number[]): this {
    this._breakValues = breakValues;
    return this;
  }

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

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): CustomBreaksBinsSpec<Datum> {
    const valueAccessor = this.getRequiredValueAccessor('Custom Breaks Bins');
    const breakValues = this.getRequiredBreakValues('Custom Breaks Bins');
    return {
      binType: BinStrategy.customBreaks,
      breakValues,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor,
    };
  }

  private getRequiredBreakValues(dimensionName: string): number[] {
    if (!this._breakValues) {
      throw new Error(
        `${dimensionName} Dimension: breakValues are required. Please use method 'breakValues' to set them.`
      );
    }
    if (this._breakValues.length < 2) {
      console.error(
        `${dimensionName} Dimension: breakValues must have at least two values.`
      );
    }
    return this._breakValues;
  }
}
