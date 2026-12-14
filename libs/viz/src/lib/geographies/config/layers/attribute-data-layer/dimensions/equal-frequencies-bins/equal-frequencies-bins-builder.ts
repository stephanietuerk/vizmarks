import { safeAssign } from 'vizmarks-app-kit';
import { interpolateLab, scaleQuantile } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { CalculatedBinsAttributeDataDimensionBuilder } from '../calculated-bins/calculated-bins-builder';
import { EqualFrequenciesAttributeDataDimension } from './equal-frequencies-bins';
import { EqualFrequenciesScaleFactory } from './equal-frequencies-bins-options';
import { EqualFrequenciesBinsSpec } from './equal-frequencies-bins-spec';

const DEFAULT = {
  _interpolator: interpolateLab,
  _nullColor: 'whitesmoke',
  _numBins: 4,
  _range: ['white', 'blue'],
  _scale: scaleQuantile,
};

export class EqualFrequenciesAttributeDataDimensionBuilder<
  Datum,
> extends CalculatedBinsAttributeDataDimensionBuilder<Datum> {
  private _numBins: number;
  private _scale: EqualFrequenciesScaleFactory;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. The number of bins to create.
   *
   * @default 4
   */
  numBins(numBins: number): this {
    this._numBins = numBins;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to create the scale for the attribute data.
   *
   * @default scaleQuantile
   */
  scale(scale: EqualFrequenciesScaleFactory): this {
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): EqualFrequenciesAttributeDataDimension<Datum> {
    return new EqualFrequenciesAttributeDataDimension({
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
  _buildSpec(): EqualFrequenciesBinsSpec<Datum> {
    this.validateValueAccessor('Equal Frequencies Bins');
    return {
      binType: BinStrategy.equalFrequencies,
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
