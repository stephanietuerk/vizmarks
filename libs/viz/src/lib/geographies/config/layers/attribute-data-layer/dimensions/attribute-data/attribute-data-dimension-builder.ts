import { DataValue } from '../../../../../../core/types/values';
import { DataDimensionBuilder } from '../../../../../../data-dimensions/dimension-builder';

export abstract class AttributeDataDimensionBuilder<
  Datum,
  AttributeValue extends DataValue,
  RangeValue extends string | number = string,
> extends DataDimensionBuilder<Datum, AttributeValue> {
  protected _nullColor: string;
  protected _range: RangeValue[];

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
   * @default ['white', 'lightslategray'] for Categorical Bins
   * @default ['white', 'slategray'] for Custom Breaks Bins
   * @default ['white', 'blue'] for Equal Frequencies Bins
   * @default ['white', 'pink', 'red'] for Equal Value Ranges Bins
   * @default ['white', 'slategray'] for No Bins
   */
  range(range: RangeValue[]): this {
    this._range = range;
    return this;
  }
}
