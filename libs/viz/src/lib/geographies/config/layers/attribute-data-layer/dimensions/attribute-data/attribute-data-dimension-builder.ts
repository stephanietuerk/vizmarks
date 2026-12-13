import { InterpolatorFactory } from 'd3';
import { DataValue } from '../../../../../../core/types/values';
import { DataDimensionBuilder } from '../../../../../../data-dimensions/dimension-builder';

export abstract class AttributeDataDimensionBuilder<
  Datum,
  AttributeValue extends DataValue,
  RangeValue extends string | number = string,
> extends DataDimensionBuilder<Datum, AttributeValue> {
  protected _interpolator: InterpolatorFactory<RangeValue, RangeValue>;
  protected _nullColor: string;
  protected _range: RangeValue[];

  /**
   * OPTIONAL. For binned dimensions, a function that will be used to create the a new range for the attribute data scale if the user's specified numBins is greater than the values in the user's specified range.
   *
   * For the No Bins dimension, this will be used to interpolate between the two colors in the range.
   *
   * @default interpolateLab
   */
  interpolator(
    interpolator: InterpolatorFactory<RangeValue, RangeValue>
  ): this {
    this._interpolator = interpolator;
    return this;
  }

  /**
   * A color that will be used if there are any geojson features provided in this dimension's geographies that do not have attribute data.
   *
   * @default 'whitesmoke'
   */
  nullColor(nullColor: string): this {
    this._nullColor = nullColor;
    return this;
  }

  /**
   * OPTIONAL. An array of values that will be used as the range in the attribute data scale.
   *
   * @default ['white', 'slategray'] for Categorical Bins
   * @default ['white', 'blue'] for Equal Frequencies Bins
   * @default ['white', 'pink', 'red'] for Equal Value Ranges Bins
   */
  range(range: RangeValue[]): this {
    this._range = range;
    return this;
  }
}
