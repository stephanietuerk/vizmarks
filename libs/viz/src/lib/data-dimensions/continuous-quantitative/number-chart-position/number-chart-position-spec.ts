import { max, min, ScaleContinuousNumeric } from 'd3';
import { NumberValue } from '../../../core/types/values';
import { isNumber } from '../../../core/utilities/type-guards';
import { ConcreteDomainPadding } from './domain-padding/concrete-domain-padding';

/** What the user asked for of a dimension that positions number values on a chart. */
export interface NumberChartPositionSpec<Datum> {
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

/** What is derived from a `NumberChartPositionSpec` and data. */
export interface ResolvedNumberChartPosition {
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
  spec: NumberChartPositionSpec<Datum>,
  data: readonly Datum[]
): NumberValue[] {
  return data.map((d) => spec.valueAccessor(d));
}

/**
 * Uses the user's domain if set, then `derivedExtent`, then the [min, max] of the values.
 *  The domain is [0, 0] if there is none of these.
 *
 * @param derivedExtent An extent that a mark derived from the values and that replaces their
 *  [min, max], for example the extent of a stack.
 */
export function resolveNumberChartPosition<Datum>(
  spec: NumberChartPositionSpec<Datum>,
  values: readonly NumberValue[],
  derivedExtent?: readonly [number, number]
): ResolvedNumberChartPosition {
  const [low, high] = spec.domain ?? derivedExtent ?? getExtent(values);
  const domain: readonly [number, number] = spec.includeZeroInDomain
    ? [Math.min(low, 0), Math.max(high, 0)]
    : [low, high];
  return {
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
  spec: NumberChartPositionSpec<Datum>,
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
