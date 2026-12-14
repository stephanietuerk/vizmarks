import { safeAssign } from 'vizmarks-app-kit';
import { interpolateLab, scaleQuantize } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { CalculatedBinsAttributeDataDimensionBuilder } from '../calculated-bins/calculated-bins-builder';
import { EqualValueRangesAttributeDataDimension } from './equal-value-ranges-bins';
import { EqualValueRangesScaleFactory } from './equal-value-ranges-bins-options';
import { EqualValueRangesBinsSpec } from './equal-value-ranges-bins-spec';

const DEFAULT = {
  _interpolator: interpolateLab,
  _nullColor: 'whitesmoke',
  _numBins: 3,
  _range: ['white', 'pink', 'red'],
  _scale: scaleQuantize,
};

export class EqualValueRangesBinsBuilder<
  Datum,
> extends CalculatedBinsAttributeDataDimensionBuilder<Datum> {
  private _domain: [number, number];
  private _numBins: number;
  private _scale: EqualValueRangesScaleFactory;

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
   * OPTIONAL. The number of bins to create.
   *
   * @default 3
   */
  numBins(numBins: number): this {
    this._numBins = numBins;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to create the scale for the attribute data.
   *
   * @default scaleQuantize
   */
  scale(scale: EqualValueRangesScaleFactory): this {
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): EqualValueRangesAttributeDataDimension<Datum> {
    return new EqualValueRangesAttributeDataDimension({
      domain: this._domain,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      numBins: this._numBins,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    });
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _buildSpec(): EqualValueRangesBinsSpec<Datum> {
    this.validateValueAccessor('Equal Value Ranges Bins');
    return {
      binType: BinStrategy.equalValueRanges,
      domain: this._domain,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      interpolator: this._interpolator,
      nullColor: this._nullColor,
      numBins: this._numBins,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    };
  }
}
