import { ScaleContinuousNumeric } from 'd3';
import { NumberValue, VisualValue } from '../../../core/types/values';
import {
  getNumberValues,
  resolveQuantitativeDomain,
} from '../quantitative-chart-position/quantitative-chart-position-spec';

/** What the user asked for of a dimension that maps number values to a visual property. */
export interface QuantitativeVisualValueSpec<Datum, Range extends VisualValue> {
  readonly kind: 'quantitative';
  readonly valueAccessor: (d: Datum) => NumberValue;
  readonly formatFunction: ((d: Datum) => string) | undefined;
  readonly formatSpecifier: string | undefined;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly [number, number] | undefined;
  readonly includeZeroInDomain: boolean;
  /** Used when `scale` is not set. */
  readonly range: readonly [Range, Range] | undefined;
  /** The scale the user set. Wins over `range` and `scaleFn`. Is also called with missing values. */
  readonly scale: ((value: NumberValue) => Range | undefined) | undefined;
  /** Called with no arguments. The domain and range are set on the scale it returns. */
  readonly scaleFn: () => ScaleContinuousNumeric<Range, Range>;
}

/** What is derived from a `QuantitativeVisualValueSpec` and data. */
export interface ResolvedQuantitativeVisualValue<Range extends VisualValue> {
  readonly kind: 'quantitative';
  /** One value per row of the data, in data order. */
  readonly values: readonly NumberValue[];
  readonly domain: readonly [number, number];
  /**
   * For a missing value, returns what the user's `scale` returns if set, otherwise the `unknown`
   *  of the D3 scale that `scaleFn` returns, which is undefined unless the user set it.
   */
  readonly scale: (value: NumberValue) => Range | undefined;
}

/**
 * `resolveQuantitativeDomain` describes how the domain is found.
 *
 * @param dimensionName A user-intelligible name for the dimension. Used for error messages. Should be title cased.
 */
export function resolveQuantitativeVisualValue<
  Datum,
  Range extends VisualValue,
>(
  spec: QuantitativeVisualValueSpec<Datum, Range>,
  data: readonly Datum[],
  dimensionName: string
): ResolvedQuantitativeVisualValue<Range> {
  const values = getNumberValues(spec, data);
  const domain = resolveQuantitativeDomain(spec, values);
  return {
    kind: 'quantitative',
    values,
    domain,
    scale: spec.scale ?? getScaleFromRange(spec, domain, dimensionName),
  };
}

function getScaleFromRange<Datum, Range extends VisualValue>(
  spec: QuantitativeVisualValueSpec<Datum, Range>,
  domain: readonly [number, number],
  dimensionName: string
): (value: NumberValue) => Range | undefined {
  if (!spec.range) {
    throw new Error(
      `${dimensionName} Dimension: Either a range or a scale must be provided.`
    );
  }
  const scale = spec.scaleFn().domain(domain).range(spec.range);
  // A D3 scale returns its `unknown` for NaN, and its type accepts NaN but not null or undefined.
  return (value) => scale(value ?? NaN);
}
