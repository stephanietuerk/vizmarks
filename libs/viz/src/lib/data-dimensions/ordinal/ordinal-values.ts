import { InternSet } from 'd3';
import { DataValue } from '../../core/types/values';

/** The values of an ordinal dimension, and its domain, derived from data. */
export interface OrdinalValues<Domain extends DataValue> {
  /** One value per row of the data, in data order. */
  readonly values: readonly Domain[];
  /** The unique values of the user's domain if set, otherwise of the data, in order of first appearance. */
  readonly domain: readonly Domain[];
  /** Whether a value is in the domain. Dates compare by value. */
  readonly domainIncludes: (value: Domain) => boolean;
}

/**
 * Returns the values of an ordinal dimension and its domain.
 *
 * @param domain The domain the user set, or undefined to take it from the data.
 */
export function resolveOrdinalValues<Datum, Domain extends DataValue>(
  valueAccessor: (d: Datum, i: number) => Domain,
  domain: readonly Domain[] | undefined,
  data: readonly Datum[]
): OrdinalValues<Domain> {
  const values = data.map((d, i) => valueAccessor(d, i));
  const domainSet = new InternSet<Domain>(domain ?? values);
  return {
    values,
    domain: [...domainSet.values()],
    domainIncludes: (value) => domainSet.has(value),
  };
}
