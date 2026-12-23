import { InternSet, ScaleBand, scaleBand, ScalePoint, scalePoint } from 'd3';
import { DataValue } from '../../../core/types/values';

/** What the user asked for of a dimension that positions string, number or Date values on a chart. */
export interface OrdinalChartPositionSpec<Datum, Domain extends DataValue> {
  readonly kind: 'ordinal';
  readonly valueAccessor: (d: Datum, i: number) => Domain;
  readonly formatFunction: ((d: Datum) => string) | undefined;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly Domain[] | undefined;
  readonly scaleType: 'band' | 'point';
  readonly align: number;
  /** Has no effect on a point scale. */
  readonly paddingInner: number;
  readonly paddingOuter: number;
}

/** What is derived from an `OrdinalChartPositionSpec` and data. */
export interface ResolvedOrdinalChartPosition<Domain extends DataValue> {
  readonly kind: 'ordinal';
  /** One value per row of the data, in data order. */
  readonly values: readonly Domain[];
  /** The unique values of the user's domain if set, otherwise of the data. */
  readonly domain: readonly Domain[];
  readonly domainIncludes: (value: Domain) => boolean;
  readonly scaleForRange: (
    range: readonly [number, number]
  ) => ScaleBand<Domain> | ScalePoint<Domain>;
}

export function resolveOrdinalChartPosition<Datum, Domain extends DataValue>(
  spec: OrdinalChartPositionSpec<Datum, Domain>,
  data: readonly Datum[],
  options: { readonly reverseDomain: boolean }
): ResolvedOrdinalChartPosition<Domain> {
  const values = data.map((d, i) => spec.valueAccessor(d, i));
  const domainSet = new InternSet<Domain>(spec.domain ?? values);
  const uniqueValues = [...domainSet.values()];
  const domain = options.reverseDomain ? uniqueValues.reverse() : uniqueValues;
  return {
    kind: 'ordinal',
    values,
    domain,
    domainIncludes: (value) => domainSet.has(value),
    scaleForRange: (range) =>
      spec.scaleType === 'point'
        ? scalePoint<Domain>()
            .domain(domain)
            .range(range)
            .padding(spec.paddingOuter)
            .align(spec.align)
        : scaleBand<Domain>()
            .domain(domain)
            .range(range)
            .paddingInner(spec.paddingInner)
            .paddingOuter(spec.paddingOuter)
            .align(spec.align),
  };
}
