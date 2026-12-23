import { safeAssign } from 'vizmarks-app-kit';
import { ScaleContinuousNumeric, scaleLinear } from 'd3';
import { NumberValue, VisualValue } from '../../../core/types/values';
import { DataDimensionBuilder } from '../../dimension-builder';
import { QuantitativeVisualValueSpec } from './quantitative-visual-value-spec';

const DEFAULT = {
  _includeZeroInDomain: false,
  _scaleFn: scaleLinear,
};

export class QuantitativeVisualValueDimensionBuilder<
  Datum,
  Range extends VisualValue,
> extends DataDimensionBuilder<Datum, NumberValue> {
  private _domain: [number, number] | undefined;
  private _formatSpecifier: string | undefined;
  private _includeZeroInDomain: boolean;
  private _range: [Range, Range] | undefined;
  private _scale: ((value: NumberValue) => Range | undefined) | undefined;
  private _scaleFn: (
    domain?: Iterable<number>,
    range?: Iterable<Range>
  ) => ScaleContinuousNumeric<Range, Range>;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Sets the domain of the scale.
   *
   * Should be in the form of [min, max].
   *
   * If not provided, the domain will be determined by the data.
   */
  domain(domain: [number, number] | null): this {
    if (domain === null) {
      this._domain = undefined;
      return this;
    }
    this._domain = domain;
    return this;
  }

  /**
   * OPTIONAL. Sets a format specifier that will be applied to the value of this dimension for display purposes.
   */
  formatSpecifier(formatSpecifier: string | null): this {
    if (formatSpecifier === null) {
      this._formatSpecifier = undefined;
      return this;
    }
    this._formatSpecifier = formatSpecifier;
    return this;
  }

  /**
   * OPTIONAL. Sets a boolean that indicates whether the domain of the dimension's scale should include zero.
   *
   * @default false
   */
  includeZeroInDomain(includeZeroInDomain: boolean): this {
    this._includeZeroInDomain = includeZeroInDomain;
    return this;
  }

  /**
   * OPTIONAL. Sets a range of visual values that will be the output from D3 scale linear.
   *
   * If not provided, a scale must be provided.
   *
   * For example, this could be a range of colors or sizes.
   *
   * To have all marks use the same visual value, use an array with a single element.
   */
  range(range: [Range, Range] | null): this {
    if (range === null) {
      this._range = undefined;
      return this;
    }
    this._range = range;
    return this;
  }

  /**
   * OPTIONAL. This is a D3 scale function that maps values from the dimension's domain to the dimension's range.
   *
   * If the user provides a custom scale function through the `scale` method, this will be ignored.
   *
   * @default d3.scaleLinear
   */
  scaleFn(
    scaleFn:
      | ((
          domain?: Iterable<number>,
          range?: Iterable<Range>
        ) => ScaleContinuousNumeric<Range, Range>)
      | null
  ): this {
    if (scaleFn === null) {
      this._scaleFn = DEFAULT._scaleFn;
      return this;
    }
    this._scaleFn = scaleFn;
    return this;
  }

  /**
   * OPTIONAL. Allows a user to set a completely custom scale that transforms the value returned by this dimension's valueAccessor into a visual value (string or number).
   *
   * The function is also called with the missing values, `null` and `undefined`, that `valueAccessor` returns.
   *
   * If not provided, a range must be provided.
   *
   * If provided, this will override any values provided to domain, range, and scaleFn.
   */
  scale(scale: ((value: NumberValue) => Range | undefined) | null): this {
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
  _build(dimensionName: string): QuantitativeVisualValueSpec<Datum, Range> {
    const valueAccessor = this.getRequiredValueAccessor(dimensionName);
    this.validateRangeOrScale(dimensionName);
    return {
      kind: 'quantitative',
      domain: this._domain,
      formatFunction: this._formatFunction,
      formatSpecifier: this._formatSpecifier,
      includeZeroInDomain: this._includeZeroInDomain,
      range: this._range,
      scale: this._scale,
      scaleFn: this._scaleFn,
      valueAccessor,
    };
  }

  private validateRangeOrScale(dimensionName: string): void {
    if (!this._range && !this._scale) {
      throw new Error(
        `${dimensionName} Dimension: Either a range or a scale must be provided.`
      );
    }
  }
}
