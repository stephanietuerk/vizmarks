import { InterpolatorFactory, ScaleLinear } from 'd3';
import { AttributeDataDimensionOptions } from '../attribute-data/attribute-data-dimension-options';

/** Creates the scale for attribute data without bins. D3's linear, power, square root and log scale factories satisfy it. */
export type NoBinsScaleFactory = () => ScaleLinear<string, string, string>;

export interface NoBinsAttributeDataDimensionOptions<
  Datum,
> extends AttributeDataDimensionOptions<Datum, number> {
  domain: [number, number];
  formatSpecifier: string;
  interpolator: InterpolatorFactory<string, string>;
  scale: NoBinsScaleFactory;
}
