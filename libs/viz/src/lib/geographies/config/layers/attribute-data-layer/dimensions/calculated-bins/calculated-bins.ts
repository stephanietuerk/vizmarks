import {
  extent,
  InterpolatorFactory,
  range,
  ScaleLinear,
  scaleLinear,
} from 'd3';
import { AttributeDataDimension } from '../attribute-data/attribute-data-dimension';

export abstract class CalculatedBinsAttributeDataDimension<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimension<Datum, number, RangeValue> {
  protected calculatedNumBins: number;
  readonly formatSpecifier: string;
  interpolator: InterpolatorFactory<RangeValue, RangeValue>;

  protected setRange(): void {
    if (this.shouldCalculateBinColors(this.calculatedNumBins, this.range)) {
      const binIndicies = range(this.calculatedNumBins);
      this.range = binIndicies.map((i) =>
        this.getColorGenerator(binIndicies)(i)
      );
    }
  }

  private shouldCalculateBinColors(
    numBins: number,
    range: RangeValue[]
  ): boolean {
    return numBins > 1 && range.length !== numBins;
  }

  private getColorGenerator(
    binIndicies: number[]
  ): ScaleLinear<RangeValue, RangeValue> {
    return scaleLinear<RangeValue>()
      .domain(extent(binIndicies))
      .range(this.range)
      .interpolate(this.interpolator);
  }
}
