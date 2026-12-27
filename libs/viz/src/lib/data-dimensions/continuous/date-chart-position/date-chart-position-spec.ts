import { max, min, ScaleTime } from 'd3';
import { DateValue } from '../../../core/types/values';
import { isDate } from '../../../core/utilities/type-guards';
import { getValuesForDomain } from '../../values-for-domain';

/** What the user asked for of a dimension that positions Date values on a chart. */
export interface DateChartPositionSpec<Datum> {
  readonly kind: 'date';
  readonly valueAccessor: (d: Datum) => DateValue;
  readonly formatFunction: ((d: Datum) => string) | undefined;
  readonly formatSpecifier: string;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly [Date, Date] | undefined;
  /** Called with no arguments. The domain and range are set on the scale it returns. */
  readonly scaleFn: () => ScaleTime<number, number>;
}

/** What is derived from a `DateChartPositionSpec` and data. */
export interface ResolvedDateChartPosition {
  readonly kind: 'date';
  /** One value per row of the data, in data order. */
  readonly values: readonly DateValue[];
  readonly domain: readonly [Date, Date];
  readonly scaleForRange: (
    range: readonly [number, number]
  ) => ScaleTime<number, number>;
}

/**
 * Uses the user's domain if set, then the [min, max] of the valid dates. If there are none,
 *  both ends of the domain are `new Date(0)`, as a quantitative dimension without numeric values has
 *  the domain [0, 0].
 *
 * @param countsForDomain Whether the value of the datum at an index counts for a domain taken
 *  from the data. Undefined counts every datum.
 */
export function resolveDateChartPosition<Datum>(
  spec: DateChartPositionSpec<Datum>,
  data: readonly Datum[],
  countsForDomain?: (i: number) => boolean
): ResolvedDateChartPosition {
  const values = data.map((d) => spec.valueAccessor(d));
  const domain =
    spec.domain ?? getExtent(getValuesForDomain(values, countsForDomain));
  return {
    kind: 'date',
    values,
    domain,
    scaleForRange: (range) => spec.scaleFn().domain(domain).range(range),
  };
}

function getExtent(values: readonly DateValue[]): readonly [Date, Date] {
  const dates = values.filter(isDate);
  return [min(dates) ?? new Date(0), max(dates) ?? new Date(0)];
}
