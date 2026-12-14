import { ScaleOrdinal } from 'd3';
import { AttributeScale } from '../../../../../../core/types/scale';
import { BinStrategy } from '../attribute-data-bin-enums';
import {
  AttributeDimensionSpecBase,
  getRowFunctions,
  ResolvedAttributeDimensionBase,
} from '../attribute-data/attribute-dimension-base';

/** Creates the scale for categorical attribute data. */
export type CategoricalBinsScaleFactory = () => ScaleOrdinal<
  string,
  string,
  string
>;

/** What the user asked for of attribute data that is categorical. */
export interface CategoricalBinsSpec<
  Datum,
> extends AttributeDimensionSpecBase<Datum> {
  readonly binType: BinStrategy.categorical;
  readonly valueAccessor: (d: Datum) => string | null | undefined;
  /** The domain the user set, or undefined to take it from the data. */
  readonly domain: readonly string[] | undefined;
  /** Called with no arguments. The domain, range and null color are set on the scale it returns. */
  readonly scale: CategoricalBinsScaleFactory;
}

/** What is derived from a `CategoricalBinsSpec` and data. */
export interface ResolvedCategoricalBins extends ResolvedAttributeDimensionBase {
  readonly binType: BinStrategy.categorical;
  /** One value per row of the data, in data order. */
  readonly values: readonly (string | null | undefined)[];
  /** The unique values of the user's domain if set, otherwise of the data. A missing value is not a category. */
  readonly domain: readonly string[];
  readonly scale: AttributeScale<string, string>;
}

export function resolveCategoricalBins<Datum>(
  spec: CategoricalBinsSpec<Datum>,
  data: readonly Datum[]
): ResolvedCategoricalBins {
  const values = data.map((d) => spec.valueAccessor(d));
  const domain = [...new Set(spec.domain ?? values.filter(isCategory))];
  const range = spec.range.slice(0, domain.length);
  const scale = spec
    .scale()
    .domain(domain)
    .range(range)
    .unknown(spec.nullColor);
  return {
    binType: BinStrategy.categorical,
    values,
    domain,
    range,
    nullColor: spec.nullColor,
    scale,
    ...getRowFunctions(spec, data, values, scale, (value) => value),
  };
}

function isCategory(value: string | null | undefined): value is string {
  return value !== null && value !== undefined;
}
