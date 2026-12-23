import { BinStrategy } from '../attribute-data-bin-enums';
import {
  CategoricalBinsSpec,
  resolveCategoricalBins,
  ResolvedCategoricalBins,
} from '../categorical-bins/categorical-bins-spec';
import {
  CustomBreaksBinsSpec,
  resolveCustomBreaksBins,
  ResolvedCustomBreaksBins,
} from '../custom-breaks/custom-breaks-bins-spec';
import {
  EqualFrequenciesBinsSpec,
  resolveEqualFrequenciesBins,
  ResolvedEqualFrequenciesBins,
} from '../equal-frequencies-bins/equal-frequencies-bins-spec';
import {
  EqualValueRangesBinsSpec,
  resolveEqualValueRangesBins,
  ResolvedEqualValueRangesBins,
} from '../equal-value-ranges-bins/equal-value-ranges-bins-spec';
import {
  NoBinsSpec,
  resolveNoBins,
  ResolvedNoBins,
} from '../no-bins/no-bins-spec';

/** What the user asked for of a dimension that maps attribute data to the fill of geographies. */
export type AttributeDimensionSpec<Datum> =
  | CategoricalBinsSpec<Datum>
  | NoBinsSpec<Datum>
  | EqualValueRangesBinsSpec<Datum>
  | EqualFrequenciesBinsSpec<Datum>
  | CustomBreaksBinsSpec<Datum>;

/** A resolved attribute dimension that sorts number values into bins. */
export type ResolvedBinnedAttributeDimension =
  | ResolvedEqualValueRangesBins
  | ResolvedEqualFrequenciesBins
  | ResolvedCustomBreaksBins;

/** A resolved attribute dimension whose values are numbers. */
export type ResolvedQuantitativeAttributeDimension =
  ResolvedNoBins | ResolvedBinnedAttributeDimension;

/** What is derived from an `AttributeDimensionSpec` and data. */
export type ResolvedAttributeDimension =
  ResolvedCategoricalBins | ResolvedQuantitativeAttributeDimension;

/**
 * @param data The data of the layer, with one row per geography.
 */
export function resolveAttributeDimension<Datum>(
  spec: AttributeDimensionSpec<Datum>,
  data: readonly Datum[]
): ResolvedAttributeDimension {
  switch (spec.binType) {
    case BinStrategy.categorical:
      return resolveCategoricalBins(spec, data);
    case BinStrategy.none:
      return resolveNoBins(spec, data);
    case BinStrategy.equalValueRanges:
      return resolveEqualValueRangesBins(spec, data);
    case BinStrategy.equalFrequencies:
      return resolveEqualFrequenciesBins(spec, data);
    case BinStrategy.customBreaks:
      return resolveCustomBreaksBins(spec, data);
  }
}
