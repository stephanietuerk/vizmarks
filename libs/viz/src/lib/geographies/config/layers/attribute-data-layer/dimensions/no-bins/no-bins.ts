import { safeAssign } from 'vizmarks-app-kit';
import { extent, InterpolatorFactory, ScaleLinear } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimension } from '../attribute-data/attribute-data-dimension';
import {
  NoBinsAttributeDataDimensionOptions,
  NoBinsScaleFactory,
} from './no-bins-options';

export class NoBinsAttributeDataDimension<Datum> extends AttributeDataDimension<
  Datum,
  number
> {
  override readonly binType: BinStrategy.none;
  domain: [number, number];
  formatSpecifier: string;
  interpolator: InterpolatorFactory<string, string>;
  scale: NoBinsScaleFactory;

  constructor(options: NoBinsAttributeDataDimensionOptions<Datum>) {
    super('number');
    this.binType = BinStrategy.none;
    safeAssign(this, options);
    if (!this.valueAccessor) {
      console.error(
        'Value accessor is required for NoBinsAttributeDataDimension'
      );
    }
  }

  setPropertiesFromData(data: Datum[]): void {
    const values = data.map(this.valueAccessor);
    this.setDomain(values);
  }

  protected setDomain(values: number[]): void {
    const domainValues = this.domain ?? values;
    this.domain = extent(domainValues);
  }

  getScale(): ScaleLinear<string, string, string> {
    return this.scale()
      .domain(this.domain)
      .range(this.range)
      .interpolate(this.interpolator)
      .unknown(this.nullColor);
  }
}
