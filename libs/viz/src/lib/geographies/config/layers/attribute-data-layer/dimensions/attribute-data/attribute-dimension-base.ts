import { extent, InterpolatorFactory } from 'd3';
import { AttributeScale } from '../../../../../../core/types/scale';
import { NumberValue } from '../../../../../../core/types/values';
import { ValueUtilities } from '../../../../../../core/utilities/values';
import { createBinRange } from './bin-range';

/** What the spec of every attribute dimension holds. */
export interface AttributeDimensionSpecBase<Datum> {
  /** Called with undefined for a geography that has no datum. */
  readonly formatFunction: ((d: Datum | undefined) => string) | undefined;
  /** The fill of a geography that has no row in the data, or whose row has no value. */
  readonly nullColor: string;
  /** The colors the user set. The resolved dimension holds the colors in use. */
  readonly range: readonly string[];
}

/** What the spec of every attribute dimension with number values holds. */
export interface QuantitativeAttributeDimensionSpecBase<
  Datum,
> extends AttributeDimensionSpecBase<Datum> {
  readonly valueAccessor: (d: Datum) => NumberValue;
  readonly formatSpecifier: string | undefined;
  readonly interpolator: InterpolatorFactory<string, string>;
}

/**
 * What every resolved attribute dimension holds.
 *
 * `fillAt` and `displayValueAt` take an index into the data the dimension was resolved with, so
 *  that a layer does not have to pair a value with a scale of the right type.
 */
export interface ResolvedAttributeDimensionBase {
  readonly nullColor: string;
  /** The colors in use, after any bin colors are generated. */
  readonly range: readonly string[];
  /** The fill of the row at an index. Is `nullColor` if the row has no value. */
  readonly fillAt: (i: number) => string;
  /**
   * The value of the row at an index as text. Is what the user's `formatFunction` returns if
   *  set, otherwise undefined if the row has no value.
   */
  readonly displayValueAt: (i: number) => string | undefined;
}

/** What every resolved attribute dimension with number values holds. */
export interface ResolvedQuantitativeAttributeDimensionBase extends ResolvedAttributeDimensionBase {
  /** One value per row of the data, in data order. */
  readonly values: readonly NumberValue[];
  readonly scale: AttributeScale<number, string>;
  /** Formats a number with the dimension's format specifier, for example for a legend. */
  readonly formatValue: (value: number) => string;
}

/**
 * Returns the [min, max] of the values, or undefined if there are no numbers. The order of a
 *  user's domain does not matter: [10, 0] gives [0, 10].
 */
export function getNumberExtent(
  values: readonly NumberValue[]
): readonly [number, number] | undefined {
  const [low, high] = extent(values, (value) => value);
  return low === undefined || high === undefined ? undefined : [low, high];
}

/**
 * Returns one color per bin. Generates the colors from the spec's range if it does not have one
 *  color per bin, except for a single bin, where the range is returned as it is.
 */
export function getCalculatedBinRange<Datum>(
  spec: QuantitativeAttributeDimensionSpecBase<Datum>,
  numBins: number
): readonly string[] {
  return numBins > 1 && spec.range.length !== numBins
    ? createBinRange([...spec.range], numBins, spec.interpolator)
    : spec.range;
}

/** Returns the members that every resolved attribute dimension with number values makes in the same way. */
export function resolveQuantitativeAttributeDimensionBase<Datum>(
  spec: QuantitativeAttributeDimensionSpecBase<Datum>,
  data: readonly Datum[],
  values: readonly NumberValue[],
  range: readonly string[],
  scale: AttributeScale<number, string>
): ResolvedQuantitativeAttributeDimensionBase {
  const formatValue = (value: number): string =>
    spec.formatSpecifier
      ? ValueUtilities.d3Format(value, spec.formatSpecifier)
      : value.toString();
  return {
    values,
    range,
    nullColor: spec.nullColor,
    scale,
    formatValue,
    ...getRowFunctions(spec, data, values, scale, formatValue),
  };
}

/**
 * Returns the functions that give the fill and the display value of a row.
 *
 * This is the one place where a row's value is passed to its scale. `Value` is the type of both.
 */
export function getRowFunctions<Datum, Value extends string | number>(
  spec: AttributeDimensionSpecBase<Datum>,
  data: readonly Datum[],
  values: readonly (Value | null | undefined)[],
  scale: AttributeScale<Value, string>,
  formatValue: (value: Value) => string
): Pick<ResolvedAttributeDimensionBase, 'fillAt' | 'displayValueAt'> {
  return {
    fillAt: (i) => {
      const value = values[i];
      return value === null || value === undefined
        ? spec.nullColor
        : scale(value);
    },
    displayValueAt: (i) => {
      if (spec.formatFunction) {
        return spec.formatFunction(data[i]);
      }
      const value = values[i];
      return value === null || value === undefined
        ? undefined
        : formatValue(value);
    },
  };
}
