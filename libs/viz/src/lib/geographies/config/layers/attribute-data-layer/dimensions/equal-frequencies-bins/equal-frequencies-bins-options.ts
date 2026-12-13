import { ScaleQuantile } from 'd3';
import { CalculatedBinsAttributeDataDimensionOptions } from '../calculated-bins/calculated-bins-options';

/** Creates the scale for attribute data that is binned into equal numbers of observations. */
export type EqualFrequenciesScaleFactory<
  RangeValue extends string | number = string,
> = () => ScaleQuantile<RangeValue, string>;

export interface EqualFrequenciesAttributeDataDimensionOptions<
  Datum,
  RangeValue extends string | number = string,
> extends CalculatedBinsAttributeDataDimensionOptions<Datum, RangeValue> {
  numBins: number;
  scale: EqualFrequenciesScaleFactory<RangeValue>;
}
