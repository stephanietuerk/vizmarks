import { safeAssign } from 'vizmarks-app-kit';
import { interpolateLab, InterpolatorFactory, scaleThreshold } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';
import { CustomBreaksBinsAttributeDataDimension } from './custom-breaks-bins';
import { CustomBreaksScaleFactory } from './custom-breaks-bins-options';
import { CustomBreaksBinsSpec } from './custom-breaks-bins-spec';

const DEFAULT = {
  _interpolator: interpolateLab,
  _nullColor: 'whitesmoke',
  _range: ['white', 'slategray'],
  _scale: scaleThreshold,
};

export class CustomBreaksBinsAttributeDataDimensionBuilder<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimensionBuilder<Datum, number, RangeValue> {
  private _breakValues: number[];
  private _formatSpecifier: string;
  private _interpolator: InterpolatorFactory<RangeValue, RangeValue>;
  private _scale: CustomBreaksScaleFactory<RangeValue>;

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
  interpolator(
    interpolator: InterpolatorFactory<RangeValue, RangeValue>
  ): this {
    this._interpolator = interpolator;
    return this;
  }

  _build(): CustomBreaksBinsAttributeDataDimension<Datum, RangeValue> {
    return new CustomBreaksBinsAttributeDataDimension({
      breakValues: this._breakValues,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    });
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   *
   * `this` has a range of strings because a spec has one: the fill of a geography is always a string.
   */
  _buildSpec(
    this: CustomBreaksBinsAttributeDataDimensionBuilder<Datum, string>
  ): CustomBreaksBinsSpec<Datum> {
    this.validateValueAccessor('Custom Breaks Bins');
    this.validateBreakValues('Custom Breaks Bins');
    return {
      binType: BinStrategy.customBreaks,
      breakValues: this._breakValues,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    };
  }

  private validateBreakValues(dimensionName: string): void {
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
  }
}
