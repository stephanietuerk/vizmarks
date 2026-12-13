import { ScaleQuantize } from 'd3';
import { CalculatedBinsAttributeDataDimensionOptions } from '../calculated-bins/calculated-bins-options';

/** Creates the scale for attribute data that is binned into equal value ranges. */
export type EqualValueRangesScaleFactory<
  RangeValue extends string | number = string,
> = () => ScaleQuantize<RangeValue, string>;

export interface EqualValueRangesAttributeDataDimensionOptions<
  Datum,
  RangeValue extends string | number = string,
> extends CalculatedBinsAttributeDataDimensionOptions<Datum, RangeValue> {
  domain: [number, number];
  numBins: number;
  scale: EqualValueRangesScaleFactory<RangeValue>;
}
