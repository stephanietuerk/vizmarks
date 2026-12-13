import { InterpolatorFactory } from 'd3';
import { AttributeScale } from '../../../../../../core/types/scale';
import { DataValue } from '../../../../../../core/types/values';
import { DataDimension } from '../../../../../../data-dimensions/dimension';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionOptions } from './attribute-data-dimension-options';

/**
 * Configuration object for attribute data that will be used to shade the map.
 *
 * The first generic parameter is the type of the attribute data.
 */
export abstract class AttributeDataDimension<
  Datum,
  AttributeValue extends DataValue,
  RangeValue extends string | number = string,
>
  extends DataDimension<Datum, AttributeValue>
  implements AttributeDataDimensionOptions<Datum, AttributeValue, RangeValue>
{
  binType: BinStrategy;
  interpolator: InterpolatorFactory<RangeValue, RangeValue>;
  nullColor: string;
  range: RangeValue[];

  /** The scale returns `nullColor`, a string, for values it cannot map to a `RangeValue`. */
  abstract getScale(): AttributeScale<AttributeValue, RangeValue | string>;

  constructor(dimensionType: 'number' | 'ordinal' | 'date') {
    super(dimensionType);
  }
}
