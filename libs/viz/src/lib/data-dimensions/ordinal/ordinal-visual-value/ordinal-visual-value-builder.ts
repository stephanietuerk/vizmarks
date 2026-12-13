import { safeAssign } from 'vizmarks-app-kit';
import { schemeTableau10 } from 'd3';
import { DataValue, VisualValue } from '../../../core/types/values';
import { DataDimensionBuilder } from '../../dimension-builder';
import { OrdinalVisualValueDimension } from './ordinal-visual-value';
import { OrdinalVisualValueSpec } from './ordinal-visual-value-spec';

const DEFAULT = {
  // A copy, so that `_buildSpec` can tell a user who set `schemeTableau10` from one who set no range.
  _range: [...schemeTableau10],
  _valueAccessor: () => '',
};

/**
 * What a mark uses for a categorical dimension where the user has set nothing.
 *
 * The mark gives these because only the mark knows `Domain` and `Range`. A constant accessor such as `() => ''` returns a `Domain` only if `Domain` is `string`.
 */
export interface OrdinalVisualValueDefaults<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
> {
  readonly range?: readonly Range[];
  readonly valueAccessor?: (d: Datum) => Domain;
}

export class OrdinalVisualValueDimensionBuilder<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
> extends DataDimensionBuilder<Datum, Domain> {
  private _domain: Domain[];
  private _range: Range[];
  private _scale: (category: Domain) => Range;
  private readonly defaultValueAccessor: (d: Datum) => Domain;

  /**
   * @param defaultRange The range to use if the user does not set one, or null if the user must set a range or a scale.
   */
  constructor(
    private readonly defaultRange: Range[] | null = DEFAULT._range as Range[]
  ) {
    super();
    safeAssign(this, DEFAULT);
    this.defaultValueAccessor = this._valueAccessor;
    this._range = defaultRange;
  }

  /**
   * OPTIONAL. Sets an array of categorical values that will be used to define the domain of the scale.
   *
   * If not provided, the domain will be determined by the data.
   */
  domain(domain: null): this;
  domain(domain: Domain[]): this;
  domain(domain: Domain[]): this {
    if (domain === null) {
      this._domain = undefined;
      return this;
    }
    this._domain = domain;
    return this;
  }

  /**
   * OPTIONAL. Sets an array of visual values that will be the output from D3 scale ordinal.
   *
   * For example, this could be an array of colors or sizes.
   *
   * To have all marks use the same visual value, use an array with a single element.
   *
   * Will not be used if `scale` is set by the user.
   *
   * @default d3.schemeTableau10
   */
  range(range: null): this;
  range(range: Range[]): this;
  range(range: Range[]): this {
    if (range === null) {
      this._range = this.defaultRange;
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
  scale(scale: null): this;
  scale(scale: (category: Domain) => Range): this;
  scale(scale: (category: Domain) => Range): this {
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
   */
  _build(
    dimensionName: string
  ): OrdinalVisualValueDimension<Datum, Domain, Range> {
    this.validateDimension(dimensionName);
    return new OrdinalVisualValueDimension({
      domain: this._domain,
      formatFunction: this._formatFunction,
      range: this._range,
      scale: this._scale,
      valueAccessor: this._valueAccessor,
    });
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   *
   * @param dimensionName A user-intelligible name for the dimension being built. Used for error messages. Should be title cased.
   * @param defaults What to use where the user has not set an accessor or a range. Replaces the defaults that `_build` uses, including the `defaultRange` given to the constructor.
   */
  _buildSpec(
    dimensionName: string,
    defaults: OrdinalVisualValueDefaults<Datum, Domain, Range> = {}
  ): OrdinalVisualValueSpec<Datum, Domain, Range> {
    const valueAccessor =
      this._valueAccessor === this.defaultValueAccessor
        ? defaults.valueAccessor
        : this._valueAccessor;
    if (!valueAccessor) {
      throw new Error(
        `${dimensionName} Dimension: a valueAccessor is required.`
      );
    }
    const range =
      this._range === this.defaultRange ? defaults.range : this._range;
    this.validateRangeOrScale(range, dimensionName);
    return {
      kind: 'ordinal',
      domain: this._domain,
      formatFunction: this._formatFunction,
      range,
      scale: this._scale,
      valueAccessor,
    };
  }

  private validateDimension(dimensionName: string): void {
    this.validateValueAccessor(dimensionName);
    this.validateRangeOrScale(this._range, dimensionName);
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
