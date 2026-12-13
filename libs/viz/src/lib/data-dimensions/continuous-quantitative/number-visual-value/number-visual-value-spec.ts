import { ScaleContinuousNumeric } from 'd3';
import { NumberValue, VisualValue } from '../../../core/types/values';
import {
  getNumberValues,
  resolveNumberDomain,
} from '../number-chart-position/number-chart-position-spec';

/** What the user asked for of a dimension that maps number values to a visual property. */
export interface NumberVisualValueSpec<Datum, Range extends VisualValue> {
  readonly kind: 'number';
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

/** What is derived from a `NumberVisualValueSpec` and data. */
export interface ResolvedNumberVisualValue<Range extends VisualValue> {
  readonly kind: 'number';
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
 * `resolveNumberDomain` describes how the domain is found.
 *
 * @param dimensionName A user-intelligible name for the dimension. Used for error messages. Should be title cased.
 */
export function resolveNumberVisualValue<Datum, Range extends VisualValue>(
  spec: NumberVisualValueSpec<Datum, Range>,
  data: readonly Datum[],
  dimensionName: string
): ResolvedNumberVisualValue<Range> {
  const values = getNumberValues(spec, data);
  const domain = resolveNumberDomain(spec, values);
  return {
    kind: 'number',
    values,
    domain,
    scale: spec.scale ?? getScaleFromRange(spec, domain, dimensionName),
  };
}

function getScaleFromRange<Datum, Range extends VisualValue>(
  spec: NumberVisualValueSpec<Datum, Range>,
  domain: readonly [number, number],
  dimensionName: string
): (value: NumberValue) => Range | undefined {
  if (!spec.range) {
    throw new Error(
      `${dimensionName} Dimension: Either a range or a scale must be provided.`
    );
  }
  return spec.scaleFn().domain(domain).range(spec.range);
}
