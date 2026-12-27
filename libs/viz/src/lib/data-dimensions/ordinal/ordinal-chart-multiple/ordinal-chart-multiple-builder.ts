import { DataValue } from '../../../core/types/values';
import { OrdinalChartMultipleSpec } from './ordinal-chart-multiple-spec';

/**
 * Builds a dimension that assigns each datum in the data to one chart of a set of charts.
 *
 * It does not extend `DataDimensionBuilder`, because a multiple has no value to format.
 */
export class OrdinalChartMultipleDimensionBuilder<
  Datum,
  Domain extends DataValue,
> {
  private _domain: Domain[] | undefined;
  private _valueAccessor: ((d: Datum) => Domain) | undefined;

  /**
   * OPTIONAL. Sets an array of values that will be used to define the domain of the dimension. Each value of the domain is one chart of the set.
   *
   * If not provided, the domain will be determined by the data, in order of first appearance.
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
   * REQUIRED. Sets a user-provided method that extracts the value for this dimension from a datum. A datum is drawn in the chart whose value equals the datum's value.
   */
  valueAccessor(valueAccessor: (d: Datum) => Domain): this {
    this._valueAccessor = valueAccessor;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   *
   * @param dimensionName A user-intelligible name for the dimension being built. Used for error messages. Should be title cased.
   */
  _build(dimensionName: string): OrdinalChartMultipleSpec<Datum, Domain> {
    if (!this._valueAccessor) {
      throw new Error(
        `${dimensionName} Dimension: valueAccessor is required. Please use method 'valueAccessor' to set it.`
      );
    }
    return {
      kind: 'ordinal',
      domain: this._domain,
      valueAccessor: this._valueAccessor,
    };
  }
}
