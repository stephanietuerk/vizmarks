import { safeAssign } from 'vizmarks-app-kit';
import { interpolateLab, InterpolatorFactory, scaleLinear } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';
import { NoBinsScaleFactory, NoBinsSpec } from './no-bins-spec';

const DEFAULT = {
  _interpolator: interpolateLab,
  _nullColor: 'whitesmoke',
  _range: ['white', 'slategray'],
  _scale: scaleLinear,
};

/**
 * Configuration object for attribute data that is quantitative and does not have bins.
 *
 * The generic parameter is the type of the attribute data.
 */
export class NoBinsAttributeDataDimensionBuilder<
  Datum,
> extends AttributeDataDimensionBuilder<Datum, NumberValue> {
  private _domain: [number, number] | undefined;
  private _formatSpecifier: string | undefined;
  private _interpolator: InterpolatorFactory<string, string>;
  private _scale: NoBinsScaleFactory;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. The domain of the scale. If not set, the domain will be inferred from the data.
   */
  domain(domain: [number, number]): this {
    this._domain = domain;
    return this;
  }

  /**
   * OPTIONAL. Sets a format specifier that will be applied to the value of this dimension using D3 format for display purposes.
   *
   * For example, this will format data values shown in a tooltip
   */
  formatSpecifier(formatSpecifier: string): this {
    this._formatSpecifier = formatSpecifier;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to interpolate between the two colors in the range.
   *
   * @default interpolateLab
   */
  interpolator(interpolator: InterpolatorFactory<string, string>): this {
    this._interpolator = interpolator;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to create the scale for the attribute data.
   *
   * @default scaleLinear
   */
  scale(scale: NoBinsScaleFactory): this {
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): NoBinsSpec<Datum> {
    const valueAccessor = this.getRequiredValueAccessor('No Bins');
    return {
      binType: BinStrategy.none,
      domain: this._domain,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor,
    };
  }
}
