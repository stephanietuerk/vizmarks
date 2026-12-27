import { DataValue } from '../../../core/types/values';
import { resolveOrdinalValues } from '../ordinal-values';

/** What the user asked for of a dimension that assigns each datum in the data to one chart of a set of charts. */
export interface OrdinalChartMultipleSpec<Datum, Domain extends DataValue> {
  readonly kind: 'ordinal';
  readonly valueAccessor: (d: Datum, i: number) => Domain;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly Domain[] | undefined;
}

/** What is derived from an `OrdinalChartMultipleSpec` and data. */
export interface ResolvedOrdinalChartMultiple<Domain extends DataValue> {
  /** One value per datum in the data, in data order. */
  readonly values: readonly Domain[];
  /** The unique values of the user's domain if set, otherwise of the data, in order of first appearance. */
  readonly domain: readonly Domain[];
  /** Whether a value is in the domain. Dates compare by value. */
  readonly domainIncludes: (value: Domain) => boolean;
}

export function resolveOrdinalChartMultiple<Datum, Domain extends DataValue>(
  spec: OrdinalChartMultipleSpec<Datum, Domain>,
  data: readonly Datum[]
): ResolvedOrdinalChartMultiple<Domain> {
  return resolveOrdinalValues(spec.valueAccessor, spec.domain, data);
}
