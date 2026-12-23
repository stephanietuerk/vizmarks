import { ScaleThreshold } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import {
  QuantitativeAttributeDimensionSpecBase,
  resolveQuantitativeAttributeDimensionBase,
  ResolvedQuantitativeAttributeDimensionBase,
} from '../attribute-data/attribute-dimension-base';
import { createBinRange } from '../attribute-data/bin-range';

/** Creates the scale for attribute data that is binned at custom breaks. */
export type CustomBreaksScaleFactory = () => ScaleThreshold<
  number,
  string,
  string
>;

/** What the user asked for of attribute data that is quantitative and binned at custom breaks. */
export interface CustomBreaksBinsSpec<
  Datum,
> extends QuantitativeAttributeDimensionSpecBase<Datum> {
  readonly binType: BinStrategy.customBreaks;
  /** The breaks as the user gave them. The resolved dimension holds them sorted. */
  readonly breakValues: readonly number[];
  /** Called with no arguments. The domain, range and null color are set on the scale it returns. */
  readonly scale: CustomBreaksScaleFactory;
}

/** What is derived from a `CustomBreaksBinsSpec` and data. */
export interface ResolvedCustomBreaksBins extends ResolvedQuantitativeAttributeDimensionBase {
  readonly binType: BinStrategy.customBreaks;
  /** Sorted from lowest to highest. The domain of the scale is all of them but the first. */
  readonly breakValues: readonly number[];
  readonly numBins: number;
}

export function resolveCustomBreaksBins<Datum>(
  spec: CustomBreaksBinsSpec<Datum>,
  data: readonly Datum[]
): ResolvedCustomBreaksBins {
  const values = data.map((d) => spec.valueAccessor(d));
  const breakValues = [...spec.breakValues].sort((a, b) => a - b);
  const numBins = breakValues.length - 1;
  const range = getRangeForBreaks(spec, numBins);
  const scale = spec
    .scale()
    .domain(breakValues.slice(1))
    .range(range)
    .unknown(spec.nullColor);
  return {
    binType: BinStrategy.customBreaks,
    breakValues,
    numBins,
    ...resolveQuantitativeAttributeDimensionBase(
      spec,
      data,
      values,
      range,
      scale
    ),
  };
}

/** Generates colors only if there are fewer colors than bins. A longer range is returned as it is. */
function getRangeForBreaks<Datum>(
  spec: CustomBreaksBinsSpec<Datum>,
  numBins: number
): readonly string[] {
  return spec.range.length < numBins
    ? createBinRange([...spec.range], numBins, spec.interpolator)
    : spec.range;
}
