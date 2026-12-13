import { ScaleOrdinal } from 'd3';
import { AttributeDataDimensionOptions } from '../attribute-data/attribute-data-dimension-options';

/** Creates the scale for categorical attribute data. */
export type CategoricalBinsScaleFactory<
  RangeValue extends string | number = string,
> = () => ScaleOrdinal<string, RangeValue, string>;

export interface CategoricalBinsOptions<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimensionOptions<Datum, string, RangeValue> {
  domain: string[];
  scale: CategoricalBinsScaleFactory<RangeValue>;
}
