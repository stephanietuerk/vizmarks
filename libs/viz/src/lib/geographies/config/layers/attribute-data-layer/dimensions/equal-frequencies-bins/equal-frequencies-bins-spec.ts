import { ScaleQuantile } from 'd3';
import { BinStrategy } from '../attribute-data-bin-enums';
import {
  getCalculatedBinRange,
  QuantitativeAttributeDimensionSpecBase,
  resolveQuantitativeAttributeDimensionBase,
  ResolvedQuantitativeAttributeDimensionBase,
} from '../attribute-data/attribute-dimension-base';

/** Creates the scale for attribute data that is binned into equal numbers of observations. */
export type EqualFrequenciesScaleFactory = () => ScaleQuantile<string, string>;

/** What the user asked for of attribute data that is quantitative and binned into equal numbers of observations. */
export interface EqualFrequenciesBinsSpec<
  Datum,
> extends QuantitativeAttributeDimensionSpecBase<Datum> {
  readonly binType: BinStrategy.equalFrequencies;
  readonly numBins: number;
  /** Called with no arguments. The domain, range and null color are set on the scale it returns. */
  readonly scale: EqualFrequenciesScaleFactory;
}

/** What is derived from an `EqualFrequenciesBinsSpec` and data. The domain of its scale is all of the values. */
export interface ResolvedEqualFrequenciesBins extends ResolvedQuantitativeAttributeDimensionBase {
  readonly binType: BinStrategy.equalFrequencies;
  readonly numBins: number;
}

export function resolveEqualFrequenciesBins<Datum>(
  spec: EqualFrequenciesBinsSpec<Datum>,
  data: readonly Datum[]
): ResolvedEqualFrequenciesBins {
  const values = data.map((d) => spec.valueAccessor(d));
  const range = getCalculatedBinRange(spec, spec.numBins);
  const scale = spec
    .scale()
    .domain(values)
    .range(range)
    .unknown(spec.nullColor);
  return {
    binType: BinStrategy.equalFrequencies,
    numBins: spec.numBins,
    ...resolveQuantitativeAttributeDimensionBase(
      spec,
      data,
      values,
      range,
      scale
    ),
  };
}
