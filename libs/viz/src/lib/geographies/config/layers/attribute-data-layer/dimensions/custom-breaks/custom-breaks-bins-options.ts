import { ScaleThreshold } from 'd3';
import { CalculatedBinsAttributeDataDimensionOptions } from '../calculated-bins/calculated-bins-options';

/** Creates the scale for attribute data that is binned at custom breaks. */
export type CustomBreaksScaleFactory<
  RangeValue extends string | number = string,
> = () => ScaleThreshold<number, RangeValue, string>;

export interface CustomBreaksBinsAttributeDataDimensionOptions<
  Datum,
  RangeValue extends string | number = string,
> extends CalculatedBinsAttributeDataDimensionOptions<Datum, RangeValue> {
  breakValues: number[];
  formatSpecifier: string;
  scale: CustomBreaksScaleFactory<RangeValue>;
}
