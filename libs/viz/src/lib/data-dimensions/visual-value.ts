import { VisualValue } from '../core/types/values';
import { formatNumber } from './chart-position';
import {
  QuantitativeVisualValueSpec,
  resolveQuantitativeVisualValue,
  ResolvedQuantitativeVisualValue,
} from './continuous/quantitative-visual-value/quantitative-visual-value-spec';
import {
  CategoricalVisualValueSpec,
  resolveCategoricalVisualValue,
  ResolvedCategoricalVisualValue,
} from './categorical/categorical-visual-value/categorical-visual-value-spec';

/** What the user asked for of a dimension that maps categories or numbers to a visual property. */
export type VisualValueSpec<Datum, Range extends VisualValue> =
  | CategoricalVisualValueSpec<Datum, string, Range>
  | QuantitativeVisualValueSpec<Datum, Range>;

/** What is derived from a `VisualValueSpec` and data. */
export type ResolvedVisualValue<Range extends VisualValue> =
  | ResolvedCategoricalVisualValue<string, Range>
  | ResolvedQuantitativeVisualValue<Range>;

/**
 * @param dimensionName A user-intelligible name for the dimension. Used for error messages. Should be title cased.
 */
export function resolveVisualValue<Datum, Range extends VisualValue>(
  spec: VisualValueSpec<Datum, Range>,
  data: readonly Datum[],
  dimensionName: string
): ResolvedVisualValue<Range> {
  return spec.kind === 'categorical'
    ? resolveCategoricalVisualValue(spec, data, dimensionName)
    : resolveQuantitativeVisualValue(spec, data, dimensionName);
}

/**
 * Returns the visual value of the row at an index. If a number dimension has no value there, it
 *  is what the dimension's scale returns for a missing value, which is undefined by default.
 */
export function getVisualValue<Range extends VisualValue>(
  dimension: ResolvedVisualValue<Range>,
  i: number
): Range | undefined {
  // The branches look the same, but TypeScript matches the value to the scale only once `kind` is known.
  return dimension.kind === 'categorical'
    ? dimension.scale(dimension.values[i])
    : dimension.scale(dimension.values[i]);
}

/**
 * Returns the text of a datum's value for display, for example, in a tooltip. Uses the
 *  `formatFunction` of the spec if set, then the `formatSpecifier` of a quantitative dimension.
 *  Returns an empty string for a missing value if there is no `formatFunction`.
 */
export function formatVisualValue<Datum, Range extends VisualValue>(
  spec: VisualValueSpec<Datum, Range>,
  datum: Datum
): string {
  if (spec.formatFunction) {
    return spec.formatFunction(datum);
  }
  return spec.kind === 'quantitative'
    ? formatNumber(spec.valueAccessor(datum), spec.formatSpecifier)
    : (spec.valueAccessor(datum)?.toString() ?? '');
}
