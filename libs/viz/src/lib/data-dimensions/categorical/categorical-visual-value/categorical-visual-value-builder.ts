import { DataValue, VisualValue } from '../../../core/types/values';
import { DataDimensionBuilder } from '../../dimension-builder';
import { CategoricalVisualValueSpec } from './categorical-visual-value-spec';

/**
 * What a marks component uses for a categorical dimension where the user has set nothing.
 *
 * The marks component gives these because only it knows `Domain` and `Range`. A constant accessor such as `() => ''` returns a `Domain` only if `Domain` is `string`.
 */
export interface CategoricalVisualValueDefaults<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
> {
  readonly range?: readonly Range[];
  readonly valueAccessor?: (d: Datum) => Domain;
}

export class CategoricalVisualValueDimensionBuilder<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
> extends DataDimensionBuilder<Datum, Domain> {
  private _domain: Domain[] | undefined;
  private _range: Range[] | undefined;
  private _scale: ((category: Domain) => Range) | undefined;

  /**
   * OPTIONAL. Sets an array of categorical values that will be used to define the domain of the scale.
   *
   * If not provided, the domain will be determined by the data.
   */
  domain(domain: Domain[] | null): this {
    if (domain === null) {
      this._domain = undefined;
      return this;
    }
    this._domain = domain;
    return this;
  }

  /**
   * OPTIONAL. Sets an array of visual values that will be the output from D3's ordinal scale.
   *
   * For example, this could be an array of colors or sizes.
   *
   * To have all marks use the same visual value, use an array with a single element.
   *
   * Will not be used if `scale` is set by the user.
   *
   * @default d3.schemeTableau10
   */
  range(range: Range[] | null): this {
    if (range === null) {
      this._range = undefined;
      return this;
    }
    this._range = range;
    return this;
  }

  /**
   * OPTIONAL. Sets a user-defined function that transforms a categorical value into a visual value.
   *
   * User must also provide their own implementation of `valueAccessor`.
   *
   * If a custom valueAccessor function is not provided, this function will not be used even if provided (due to default value of `valueAccessor`).
   */
  scale(scale: ((category: Domain) => Range) | null): this {
    if (scale === null) {
      this._scale = undefined;
      return this;
    }
    this._scale = scale;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   *
   * @param dimensionName A user-intelligible name for the dimension being built. Used for error messages. Should be title cased.
   * @param defaults What to use where the user has not set an accessor or a range.
   */
  _build(
    dimensionName: string,
    defaults: CategoricalVisualValueDefaults<Datum, Domain, Range> = {}
  ): CategoricalVisualValueSpec<Datum, Domain, Range> {
    const valueAccessor = this._valueAccessor ?? defaults.valueAccessor;
    if (!valueAccessor) {
      throw new Error(
        `${dimensionName} Dimension: a valueAccessor is required.`
      );
    }
    const range = this._range ?? defaults.range;
    this.validateRangeOrScale(range, dimensionName);
    return {
      kind: 'categorical',
      domain: this._domain,
      formatFunction: this._formatFunction,
      range,
      scale: this._scale,
      valueAccessor,
    };
  }

  private validateRangeOrScale(
    range: readonly Range[] | undefined,
    dimensionName: string
  ): void {
    if (!range && !this._scale) {
      throw new Error(
        `${dimensionName} Dimension: Either a range or a scale must be provided.`
      );
    }
  }
}
