import { InterpolatorFactory } from 'd3';
import { AttributeDataDimension } from '../attribute-data/attribute-data-dimension';
import { createBinRange } from '../attribute-data/bin-range';

export abstract class CalculatedBinsAttributeDataDimension<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimension<Datum, number, RangeValue> {
  protected calculatedNumBins: number;
  readonly formatSpecifier: string;
  interpolator: InterpolatorFactory<RangeValue, RangeValue>;

  protected setRange(): void {
    if (this.shouldCalculateBinColors(this.calculatedNumBins, this.range)) {
      this.range = createBinRange(
        this.range,
        this.calculatedNumBins,
        this.interpolator
      );
    }
  }

  private shouldCalculateBinColors(
    numBins: number,
    range: RangeValue[]
  ): boolean {
    return numBins > 1 && range.length !== numBins;
  }
}
