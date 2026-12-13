import { safeAssign } from 'vizmarks-app-kit';
import { scaleOrdinal } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';
import { CategoricalBinsAttributeDataDimension } from './categorical-bins';
import { CategoricalBinsScaleFactory } from './categorical-bins-options';
import { CategoricalBinsSpec } from './categorical-bins-spec';

const DEFAULT = {
  _nullColor: 'whitesmoke',
  _range: ['white', 'lightslategray'],
  _scale: scaleOrdinal,
  _valueAccessor: () => '',
};

export class CategoricalBinsBuilder<
  Datum,
  RangeValue extends string | number = string,
> extends AttributeDataDimensionBuilder<Datum, string, RangeValue> {
  private _domain: string[];
  private _scale: CategoricalBinsScaleFactory<RangeValue>;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Sets the domain of the scale. If not set, the domain will be inferred from the data.
   */
  domain(domain: string[]): this {
    this._domain = domain;
    return this;
  }

  /**
   * OPTIONAL. A function that will be used to create the scale for the attribute data.
   *
   * @default scaleOrdinal
   */
  scale(scale: CategoricalBinsScaleFactory<RangeValue>): this {
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): CategoricalBinsAttributeDataDimension<Datum, RangeValue> {
    return new CategoricalBinsAttributeDataDimension({
      domain: this._domain,
      formatFunction: this._formatFunction,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    });
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   *
   * `this` has a range of strings because a spec has one: the fill of a geography is always a string.
   */
  _buildSpec(
    this: CategoricalBinsBuilder<Datum, string>
  ): CategoricalBinsSpec<Datum> {
    this.validateValueAccessor('Categorical Bins');
    return {
      binType: BinStrategy.categorical,
      domain: this._domain,
      formatFunction: this._formatFunction,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    };
  }
}
