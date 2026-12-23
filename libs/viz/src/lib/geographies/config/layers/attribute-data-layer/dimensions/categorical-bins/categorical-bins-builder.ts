import { safeAssign } from 'vizmarks-app-kit';
import { scaleOrdinal } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import { AttributeDataDimensionBuilder } from '../attribute-data/attribute-data-dimension-builder';
import {
  CategoricalBinsScaleFactory,
  CategoricalBinsSpec,
} from './categorical-bins-spec';

const DEFAULT = {
  _nullColor: 'whitesmoke',
  _range: ['white', 'lightslategray'],
  _scale: scaleOrdinal,
  _valueAccessor: () => '',
};

export class CategoricalBinsBuilder<
  Datum,
> extends AttributeDataDimensionBuilder<Datum, string | null | undefined> {
  private _domain: string[] | undefined;
  private _scale: CategoricalBinsScaleFactory;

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
  scale(scale: CategoricalBinsScaleFactory): this {
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): CategoricalBinsSpec<Datum> {
    const valueAccessor = this.getRequiredValueAccessor('Categorical Bins');
    return {
      binType: BinStrategy.categorical,
      domain: this._domain,
      formatFunction: this._formatFunction,
      nullColor: this._nullColor,
      range: this._range,
      scale: this._scale,
      valueAccessor,
    };
  }
}
