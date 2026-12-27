import { InternSet, scaleOrdinal } from 'd3';
import { DataValue, VisualValue } from '../../../core/types/values';
import { getValuesForDomain } from '../../values-for-domain';

/** What the user asked for of a dimension that maps categorical values to a visual property. */
export interface CategoricalVisualValueSpec<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
> {
  readonly kind: 'categorical';
  readonly valueAccessor: (d: Datum) => Domain;
  readonly formatFunction: ((d: Datum) => string) | undefined;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly Domain[] | undefined;
  /** Used when `scale` is not set. */
  readonly range: readonly Range[] | undefined;
  /** The scale the user set. Wins over `range`. */
  readonly scale: ((value: Domain) => Range) | undefined;
}

/** What is derived from an `CategoricalVisualValueSpec` and data. */
export interface ResolvedCategoricalVisualValue<
  Domain extends DataValue,
  Range extends VisualValue,
> {
  readonly kind: 'categorical';
  /** One value per row of the data, in data order. */
  readonly values: readonly Domain[];
  /** The unique values of the user's domain if set, otherwise of the data. */
  readonly domain: readonly Domain[];
  readonly domainIncludes: (value: Domain) => boolean;
  readonly scale: (value: Domain) => Range;
}

/**
 * @param dimensionName A user-intelligible name for the dimension. Used for error messages. Should be title cased.
 * @param countsForDomain Whether the value of the datum at an index counts for a domain taken
 *  from the data. Undefined counts every datum.
 */
export function resolveCategoricalVisualValue<
  Datum,
  Domain extends DataValue,
  Range extends VisualValue,
>(
  spec: CategoricalVisualValueSpec<Datum, Domain, Range>,
  data: readonly Datum[],
  dimensionName: string,
  countsForDomain?: (i: number) => boolean
): ResolvedCategoricalVisualValue<Domain, Range> {
  const values = data.map((d) => spec.valueAccessor(d));
  const domainSet = new InternSet<Domain>(
    spec.domain ?? getValuesForDomain(values, countsForDomain)
  );
  const domain = [...domainSet.values()];
  return {
    kind: 'categorical',
    values,
    domain,
    domainIncludes: (value) => domainSet.has(value),
    scale: spec.scale ?? getScaleFromRange(domain, spec.range, dimensionName),
  };
}

function getScaleFromRange<Domain extends DataValue, Range extends VisualValue>(
  domain: readonly Domain[],
  range: readonly Range[] | undefined,
  dimensionName: string
): (value: Domain) => Range {
  if (!range) {
    throw new Error(
      `${dimensionName} Dimension: Either a range or a scale must be provided.`
    );
  }
  return scaleOrdinal<Domain, Range>(domain, range);
}
