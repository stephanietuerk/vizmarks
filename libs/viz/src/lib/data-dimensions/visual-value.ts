import { VisualValue } from '../core/types/values';
import {
  NumberVisualValueSpec,
  resolveNumberVisualValue,
  ResolvedNumberVisualValue,
} from './continuous-quantitative/number-visual-value/number-visual-value-spec';
import {
  OrdinalVisualValueSpec,
  resolveOrdinalVisualValue,
  ResolvedOrdinalVisualValue,
} from './ordinal/ordinal-visual-value/ordinal-visual-value-spec';

/** What the user asked for of a dimension that maps categories or numbers to a visual property. */
export type VisualValueSpec<Datum, Range extends VisualValue> =
  | OrdinalVisualValueSpec<Datum, string, Range>
  | NumberVisualValueSpec<Datum, Range>;

/** What is derived from a `VisualValueSpec` and data. */
export type ResolvedVisualValue<Range extends VisualValue> =
  ResolvedOrdinalVisualValue<string, Range> | ResolvedNumberVisualValue<Range>;

/**
 * @param dimensionName A user-intelligible name for the dimension. Used for error messages. Should be title cased.
 */
export function resolveVisualValue<Datum, Range extends VisualValue>(
  spec: VisualValueSpec<Datum, Range>,
  data: readonly Datum[],
  dimensionName: string
): ResolvedVisualValue<Range> {
  return spec.kind === 'ordinal'
    ? resolveOrdinalVisualValue(spec, data, dimensionName)
    : resolveNumberVisualValue(spec, data, dimensionName);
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
  return dimension.kind === 'ordinal'
    ? dimension.scale(dimension.values[i])
    : dimension.scale(dimension.values[i]);
}
