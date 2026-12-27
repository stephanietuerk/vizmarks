import { InternSet } from 'd3';
import { DataValue } from '../../core/types/values';
import { getValuesForDomain } from '../values-for-domain';

/** The values of an ordinal dimension, and its domain, derived from data. */
export interface OrdinalValues<Domain extends DataValue> {
  /** One value per datum in the data, in data order. */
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
 * @param countsForDomain Whether the value of the datum at an index counts for a domain taken
 *  from the data. Undefined counts every datum.
 */
export function resolveOrdinalValues<Datum, Domain extends DataValue>(
  valueAccessor: (d: Datum, i: number) => Domain,
  domain: readonly Domain[] | undefined,
  data: readonly Datum[],
  countsForDomain?: (i: number) => boolean
): OrdinalValues<Domain> {
  const values = data.map((d, i) => valueAccessor(d, i));
  const domainSet = new InternSet<Domain>(
    domain ?? getValuesForDomain(values, countsForDomain)
  );
  return {
    values,
    domain: [...domainSet.values()],
    domainIncludes: (value) => domainSet.has(value),
  };
}
