/**
 * Returns the values that a domain found from the data comes from: the values of the datums
 *  for which `countsForDomain` is true, or every value if it is undefined.
 *
 * A resolved dimension keeps one value per datum in the data, so that indices stay indices
 *  into the data, and finds its domain from these values.
 *
 * @param countsForDomain Whether the value of the datum at an index counts for the domain.
 */
export function getValuesForDomain<T>(
  values: readonly T[],
  countsForDomain: ((i: number) => boolean) | undefined
): readonly T[] {
  return countsForDomain ? values.filter((_, i) => countsForDomain(i)) : values;
}
