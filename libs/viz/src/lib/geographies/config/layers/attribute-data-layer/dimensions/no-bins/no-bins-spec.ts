import { InterpolatorFactory } from 'd3';
import { AttributeScale } from '../../../../../../core/types/scale';
import { BinStrategy } from '../attribute-data-bin-enums';
import {
  getNumberExtent,
  QuantitativeAttributeDimensionSpecBase,
  resolveQuantitativeAttributeDimensionBase,
  ResolvedQuantitativeAttributeDimensionBase,
} from '../attribute-data/attribute-dimension-base';

/** Creates the scale for attribute data without bins. D3's linear, power, square root and log scale factories satisfy it. */
export type NoBinsScaleFactory = () => NoBinsScale;

/**
 * A continuous scale from numbers to colors, with the methods that set it up.
 *
 * Declares only what the library uses, because the types of D3's continuous scales are not
 *  assignable to each other.
 */
interface NoBinsScale extends AttributeScale<number, string> {
  domain: {
    (): number[];
    (domain: Iterable<number>): NoBinsScale;
  };
  range: {
    (): string[];
    (range: Iterable<string>): NoBinsScale;
  };
  interpolate: (
    interpolator: InterpolatorFactory<string, string>
  ) => NoBinsScale;
  unknown: (value: string) => NoBinsScale;
}

/** What the user asked for of attribute data that is quantitative and does not have bins. */
export interface NoBinsSpec<
  Datum,
> extends QuantitativeAttributeDimensionSpecBase<Datum> {
  readonly binType: BinStrategy.none;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly [number, number] | undefined;
  /** Called with no arguments. The domain, range, interpolator and null color are set on the scale it returns. */
  readonly scale: NoBinsScaleFactory;
}

/** What is derived from a `NoBinsSpec` and data. */
export interface ResolvedNoBins extends ResolvedQuantitativeAttributeDimensionBase {
  readonly binType: BinStrategy.none;
  /** The [min, max] of the user's domain if set, otherwise of the values. Is [0, 0] if there are no numbers. */
  readonly domain: readonly [number, number];
}

export function resolveNoBins<Datum>(
  spec: NoBinsSpec<Datum>,
  data: readonly Datum[]
): ResolvedNoBins {
  const values = data.map((d) => spec.valueAccessor(d));
  const domain = getNumberExtent(spec.domain ?? values) ?? [0, 0];
  const scale = spec
    .scale()
    .domain(domain)
    .range(spec.range)
    .interpolate(spec.interpolator)
    .unknown(spec.nullColor);
  return {
    binType: BinStrategy.none,
    domain,
    ...resolveQuantitativeAttributeDimensionBase(
      spec,
      data,
      values,
      spec.range,
      scale
    ),
  };
}
