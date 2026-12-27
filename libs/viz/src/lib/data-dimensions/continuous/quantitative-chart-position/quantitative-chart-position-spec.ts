import { max, min, ScaleContinuousNumeric } from 'd3';
import { NumberValue } from '../../../core/types/values';
import { isNumber } from '../../../core/utilities/type-guards';
import { getValuesForDomain } from '../../values-for-domain';
import { ConcreteDomainPadding } from './domain-padding/concrete-domain-padding';

/** What the user asked for of a dimension that positions number values on a chart. */
export interface QuantitativeChartPositionSpec<Datum> {
  readonly kind: 'quantitative';
  readonly valueAccessor: (d: Datum) => NumberValue;
  readonly formatFunction: ((d: Datum) => string) | undefined;
  readonly formatSpecifier: string | undefined;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly [number, number] | undefined;
  readonly includeZeroInDomain: boolean;
  readonly domainPadding: ConcreteDomainPadding | undefined;
  readonly scaleFn: (
    domain?: Iterable<number>,
    range?: Iterable<number>
  ) => ScaleContinuousNumeric<number, number>;
}

/** What is derived from a `QuantitativeChartPositionSpec` and data. */
export interface ResolvedQuantitativeChartPosition {
  readonly kind: 'quantitative';
  /** One value per row of the data, in data order. */
  readonly values: readonly NumberValue[];
  /**
   * The domain before padding. Padding depends on the chart's pixel range, so the padded
   *  domain exists only on a scale made by `scaleForRange`. Read it with `scale.domain()`.
   */
  readonly domain: readonly [number, number];
  readonly domainIncludesZero: boolean;
  readonly scaleForRange: (
    range: readonly [number, number]
  ) => ScaleContinuousNumeric<number, number>;
}

export function getNumberValues<Datum>(
  spec: { readonly valueAccessor: (d: Datum) => NumberValue },
  data: readonly Datum[]
): NumberValue[] {
  return data.map((d) => spec.valueAccessor(d));
}

/**
 * Returns the domain of a dimension whose values are numbers. Uses the user's domain if set,
 *  then `derivedExtent`, then the [min, max] of the values. The domain is [0, 0] if there is
 *  none of these.
 *
 * @param derivedExtent An extent that the marks derived from the values and that replaces
 *  their [min, max], for example the extent of a stack.
 */
export function resolveQuantitativeDomain(
  options: {
    readonly domain: readonly [number, number] | undefined;
    readonly includeZeroInDomain: boolean;
  },
  values: readonly NumberValue[],
  derivedExtent?: readonly [number, number]
): readonly [number, number] {
  const [low, high] = options.domain ?? derivedExtent ?? getExtent(values);
  return options.includeZeroInDomain
    ? [Math.min(low, 0), Math.max(high, 0)]
    : [low, high];
}

/**
 * `resolveQuantitativeDomain` describes how the domain is found, and `derivedExtent`.
 *
 * @param countsForDomain Whether the value of the datum at an index counts for a domain taken
 *  from the values. Undefined counts every datum. Has no effect on `derivedExtent`.
 */
export function resolveQuantitativeChartPosition<Datum>(
  spec: QuantitativeChartPositionSpec<Datum>,
  values: readonly NumberValue[],
  derivedExtent?: readonly [number, number],
  countsForDomain?: (i: number) => boolean
): ResolvedQuantitativeChartPosition {
  const domain = resolveQuantitativeDomain(
    spec,
    getValuesForDomain(values, countsForDomain),
    derivedExtent
  );
  return {
    kind: 'quantitative',
    values,
    domain,
    domainIncludesZero: domain[0] <= 0 && 0 <= domain[1],
    scaleForRange: (range) =>
      spec
        .scaleFn()
        .domain(getScaleDomain(spec, domain, range))
        .range(range),
  };
}

function getExtent(values: readonly NumberValue[]): readonly [number, number] {
  const numbers = values.filter(isNumber);
  return [min(numbers) ?? 0, max(numbers) ?? 0];
}

function getScaleDomain<Datum>(
  spec: QuantitativeChartPositionSpec<Datum>,
  domain: readonly [number, number],
  range: readonly [number, number]
): readonly [number, number] {
  return spec.domainPadding
    ? spec.domainPadding.getPaddedDomain([domain[0], domain[1]], spec.scaleFn, [
        range[0],
        range[1],
      ])
    : domain;
}
