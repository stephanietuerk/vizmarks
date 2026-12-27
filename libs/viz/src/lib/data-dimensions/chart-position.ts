import { format, utcFormat } from 'd3';
import { hasBandwidth, PositionScale } from '../core/types/scale';
import { DataValue, DateValue, NumberValue } from '../core/types/values';
import { isDate, isNumber } from '../core/utilities/type-guards';
import {
  DateChartPositionSpec,
  resolveDateChartPosition,
  ResolvedDateChartPosition,
} from './continuous/date-chart-position/date-chart-position-spec';
import {
  getNumberValues,
  QuantitativeChartPositionSpec,
  resolveQuantitativeChartPosition,
  ResolvedQuantitativeChartPosition,
} from './continuous/quantitative-chart-position/quantitative-chart-position-spec';
import {
  OrdinalChartPositionSpec,
  resolveOrdinalChartPosition,
  ResolvedOrdinalChartPosition,
} from './ordinal/ordinal-chart-position/ordinal-chart-position-spec';

/** What the user asked for of a dimension that positions number or Date values on a continuous scale. */
export type ContinuousChartPositionSpec<Datum> =
  QuantitativeChartPositionSpec<Datum> | DateChartPositionSpec<Datum>;

/** What the user asked for of a dimension that positions values of any kind. */
export type ChartPositionSpec<Datum, Ordinal extends DataValue> =
  ContinuousChartPositionSpec<Datum> | OrdinalChartPositionSpec<Datum, Ordinal>;

/** What is derived from a `ContinuousChartPositionSpec` and data. */
export type ResolvedContinuousChartPosition =
  ResolvedQuantitativeChartPosition | ResolvedDateChartPosition;

/** What is derived from a `ChartPositionSpec` and data. */
export type ResolvedChartPosition<Ordinal extends DataValue> =
  ResolvedContinuousChartPosition | ResolvedOrdinalChartPosition<Ordinal>;

/**
 * @param countsForDomain Whether the value of the datum at an index counts for a domain taken
 *  from the data. Undefined counts every datum.
 */
export function resolveContinuousChartPosition<Datum>(
  spec: ContinuousChartPositionSpec<Datum>,
  data: readonly Datum[],
  countsForDomain?: (i: number) => boolean
): ResolvedContinuousChartPosition {
  return spec.kind === 'date'
    ? resolveDateChartPosition(spec, data, countsForDomain)
    : resolveQuantitativeChartPosition(
        spec,
        getNumberValues(spec, data),
        undefined,
        countsForDomain
      );
}

export function resolveChartPosition<Datum, Ordinal extends DataValue>(
  spec: ChartPositionSpec<Datum, Ordinal>,
  data: readonly Datum[],
  options: { readonly reverseOrdinalDomain: boolean }
): ResolvedChartPosition<Ordinal> {
  return spec.kind === 'ordinal'
    ? resolveOrdinalChartPosition(spec, data, {
        reverseDomain: options.reverseOrdinalDomain,
      })
    : resolveContinuousChartPosition(spec, data);
}

/**
 * Whether the row at an index can be placed. It can if its value is a number, a valid date, or
 *  an ordinal value that is in the domain.
 */
export function canPosition<Ordinal extends DataValue>(
  dimension: ResolvedChartPosition<Ordinal>,
  i: number
): boolean {
  switch (dimension.kind) {
    case 'quantitative':
      return isNumber(dimension.values[i]);
    case 'date':
      return isDate(dimension.values[i]);
    case 'ordinal':
      return dimension.domainIncludes(dimension.values[i]);
  }
}

/**
 * Whether a chart's scale could have been made from a resolved position dimension. A
 *  continuous dimension needs a scale without bands. An ordinal dimension needs a band or
 *  point scale that has a position for every value of its domain.
 */
export function scaleFitsPosition<Ordinal extends DataValue>(
  scale: PositionScale<DataValue | null | undefined>,
  dimension: ResolvedChartPosition<Ordinal>
): boolean {
  return dimension.kind === 'ordinal'
    ? hasBandwidth(scale) &&
        dimension.domain.every((value) => scale(value) !== undefined)
    : !hasBandwidth(scale);
}

/**
 * Returns the text of a datum's value for display, for example, in a tooltip. Uses the
 *  `formatFunction` of the spec if set, then its `formatSpecifier`. Returns an empty string for
 *  a missing value if there is no `formatFunction`.
 *
 * @param i The index of the datum in the data.
 */
export function formatPositionValue<Datum, Ordinal extends DataValue>(
  spec: ChartPositionSpec<Datum, Ordinal>,
  datum: Datum,
  i: number
): string {
  if (spec.formatFunction) {
    return spec.formatFunction(datum);
  }
  switch (spec.kind) {
    case 'quantitative':
      return formatNumber(spec.valueAccessor(datum), spec.formatSpecifier);
    case 'date':
      return formatDate(spec.valueAccessor(datum), spec.formatSpecifier);
    case 'ordinal':
      return spec.valueAccessor(datum, i)?.toString() ?? '';
  }
}

/** Returns the text of a number, or an empty string for a missing value. */
export function formatNumber(
  value: NumberValue,
  formatSpecifier: string | undefined
): string {
  if (!isNumber(value)) {
    return '';
  }
  return formatSpecifier ? format(formatSpecifier)(value) : value.toString();
}

function formatDate(value: DateValue, formatSpecifier: string): string {
  if (!isDate(value)) {
    return '';
  }
  return formatSpecifier ? utcFormat(formatSpecifier)(value) : value.toString();
}
