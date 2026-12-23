import { ScaleQuantize } from 'd3';
import { NumberValue } from '../../../../../../core/types/values';
import { BinStrategy } from '../attribute-data-bin-enums';
import {
  getCalculatedBinRange,
  getNumberExtent,
  QuantitativeAttributeDimensionSpecBase,
  resolveQuantitativeAttributeDimensionBase,
  ResolvedQuantitativeAttributeDimensionBase,
} from '../attribute-data/attribute-dimension-base';

/** Creates the scale for attribute data that is binned into equal value ranges. */
export type EqualValueRangesScaleFactory = () => ScaleQuantize<string, string>;

/** What the user asked for of attribute data that is quantitative and binned into equal value ranges. */
export interface EqualValueRangesBinsSpec<
  Datum,
> extends QuantitativeAttributeDimensionSpecBase<Datum> {
  readonly binType: BinStrategy.equalValueRanges;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly [number, number] | undefined;
  /** The number of bins the user set. The resolved dimension holds the number in use. */
  readonly numBins: number;
  /** Called with no arguments. The domain, range and null color are set on the scale it returns. */
  readonly scale: EqualValueRangesScaleFactory;
}

/** What is derived from an `EqualValueRangesBinsSpec` and data. */
export interface ResolvedEqualValueRangesBins extends ResolvedQuantitativeAttributeDimensionBase {
  readonly binType: BinStrategy.equalValueRanges;
  /**
   * The [min, max] of the user's domain if set, otherwise of the values. Is [0, 0] if there are
   *  no numbers. If values are formatted as integers and there are fewer integers than bins, the
   *  domain is [min, max + 1], rounded.
   */
  readonly domain: readonly [number, number];
  /** The number of bins in use. Is lower than the user's if values are formatted as integers and there are fewer integers than bins. */
  readonly numBins: number;
}

interface DomainAndNumBins {
  readonly domain: readonly [number, number];
  readonly numBins: number;
}

export function resolveEqualValueRangesBins<Datum>(
  spec: EqualValueRangesBinsSpec<Datum>,
  data: readonly Datum[]
): ResolvedEqualValueRangesBins {
  const values = data.map((d) => spec.valueAccessor(d));
  const { domain, numBins } = resolveDomainAndNumBins(spec, values);
  const range = getCalculatedBinRange(spec, numBins);
  const scale = spec
    .scale()
    .domain(domain)
    .range(range)
    .unknown(spec.nullColor);
  return {
    binType: BinStrategy.equalValueRanges,
    domain,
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

function resolveDomainAndNumBins<Datum>(
  spec: EqualValueRangesBinsSpec<Datum>,
  values: readonly NumberValue[]
): DomainAndNumBins {
  const domain = getNumberExtent(spec.domain ?? values);
  if (!domain) {
    return { domain: [0, 0], numBins: spec.numBins };
  }
  return spec.formatSpecifier?.includes('0f')
    ? getOneBinPerIntegerAtMost(domain, spec.numBins)
    : { domain, numBins: spec.numBins };
}

/** Lowers the number of bins to the number of integers in the domain if there are fewer integers than bins. */
function getOneBinPerIntegerAtMost(
  domain: readonly [number, number],
  numBins: number
): DomainAndNumBins {
  const low = Math.round(domain[0]);
  const high = Math.round(domain[1]);
  const numIntegers = Math.abs(high - low) + 1;
  return numIntegers < numBins
    ? { domain: [low, high + 1], numBins: numIntegers }
    : { domain, numBins };
}
