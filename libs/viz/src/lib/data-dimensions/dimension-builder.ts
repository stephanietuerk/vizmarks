import { DataValue } from '../core/types/values';

export abstract class DataDimensionBuilder<
  Datum,
  TDataValue extends DataValue | null | undefined,
  /** What `formatFunction` is called with. Includes undefined if a drawn mark can have no datum. */
  TFormatDatum = Datum,
> {
  protected _formatFunction: ((d: TFormatDatum) => string) | undefined;
  protected _valueAccessor: ((d: Datum) => TDataValue) | undefined;

  /**
   * OPTIONAL. Sets a function that will be applied to the value of this dimension for display purposes.
   *
   * If provided, this function will be used instead of the format specifier (available only for quantitative dimensions)
   */
  formatFunction(formatFunction: ((d: TFormatDatum) => string) | null): this {
    if (formatFunction === null) {
      this._formatFunction = undefined;
      return this;
    }
    this._formatFunction = formatFunction;
    return this;
  }

  /**
   * Sets a user-provided method that extracts the value for this dimension from a datum.
   *
   * REQUIRED. for quantitative dimensions, for ordinal dimensions that position marks, and for the color of stacked area.
   *
   * OPTIONAL. for other categorical dimensions, though if not provided, the properties of those dimensions cannot reflect the data values.
   */
  valueAccessor(valueAccessor: (d: Datum) => TDataValue): this {
    this._valueAccessor = valueAccessor;
    return this;
  }

  /** Returns the accessor the user set, or throws an error that names the dimension. */
  protected getRequiredValueAccessor(
    dimensionName: string
  ): (d: Datum) => TDataValue {
    if (!this._valueAccessor) {
      throw new Error(
        `${dimensionName} Dimension: valueAccessor is required. Please use method 'valueAccessor' to set it.`
      );
    }
    return this._valueAccessor;
  }
}
