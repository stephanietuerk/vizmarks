import { InterpolatorFactory } from 'd3';
import { DataValue } from '../../../../../../core/types/values';
import { DataDimensionOptions } from '../../../../../../data-dimensions/dimension-options';

export interface AttributeDataDimensionOptions<
  Datum,
  AttributeValue extends DataValue,
  RangeValue extends string | number = string,
> extends DataDimensionOptions<Datum, AttributeValue> {
  interpolator: InterpolatorFactory<RangeValue, RangeValue>;
  nullColor: string;
  range: RangeValue[];
}
