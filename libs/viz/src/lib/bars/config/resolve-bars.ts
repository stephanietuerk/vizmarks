import { DataValue, NumberValue } from '../../core/types/values';
import { isNumber } from '../../core/utilities/type-guards';
import {
  getNumberValues,
  resolveQuantitativeChartPosition,
} from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import {
  ResolvedCategoricalChartPosition,
  resolveCategoricalChartPosition,
} from '../../data-dimensions/categorical/categorical-chart-position/categorical-chart-position-spec';
import {
  ResolvedCategoricalVisualValue,
  resolveCategoricalVisualValue,
} from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { BarsConfig, SimpleBarsLayout } from './bars-config';
import {
  BarsDimensions,
  HORIZONTAL_BARS_DIMENSIONS,
  VERTICAL_BARS_DIMENSIONS,
} from './bars-dimensions';
import { BarsSpec, SimpleBarsLayoutSpec } from './bars-spec';

/** What every layout derives from a spec in the same way, before it finds its own rows and domain. */
export interface BarsCategories<TCategoricalValue extends DataValue> {
  readonly dimensions: BarsDimensions;
  readonly categorical: ResolvedCategoricalChartPosition<TCategoricalValue>;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  readonly quantitativeValues: readonly NumberValue[];
  readonly hasNegativeValues: boolean;
}

export function resolveBarsCategories<
  Datum,
  TCategoricalValue extends DataValue,
>(spec: BarsSpec<Datum, TCategoricalValue>): BarsCategories<TCategoricalValue> {
  const dimensions =
    spec.orientation === 'horizontal'
      ? HORIZONTAL_BARS_DIMENSIONS
      : VERTICAL_BARS_DIMENSIONS;
  const quantitativeValues = getNumberValues(spec.quantitative, spec.data);
  return {
    dimensions,
    categorical: resolveCategoricalChartPosition(spec.categorical, spec.data, {
      reverseDomain: dimensions.isHorizontal,
    }),
    color: resolveCategoricalVisualValue(spec.color, spec.data, 'Color'),
    quantitativeValues,
    hasNegativeValues: quantitativeValues.some(
      (value) => isNumber(value) && value < 0
    ),
  };
}

/** Returns the indices of the data whose categorical value and category are both in their domains. */
export function getIndicesInBothDomains<TCategoricalValue extends DataValue>(
  categorical: ResolvedCategoricalChartPosition<TCategoricalValue>,
  color: ResolvedCategoricalVisualValue<string, string>
): number[] {
  return categorical.values
    .map((_, i) => i)
    .filter(
      (i) =>
        categorical.domainIncludes(categorical.values[i]) &&
        color.domainIncludes(color.values[i])
    );
}

/** Returns the key of a bar in a layout where bars of several categories share a categorical value. */
export function getCategoryBarKey<TCategoricalValue extends DataValue>(
  categorical: ResolvedCategoricalChartPosition<TCategoricalValue>,
  color: ResolvedCategoricalVisualValue<string, string>
): (i: number) => string {
  return (i) => `${color.values[i]}-${categorical.values[i]}`;
}

export function resolveSimpleBars<Datum, TCategoricalValue extends DataValue>(
  spec: BarsSpec<Datum, TCategoricalValue, SimpleBarsLayoutSpec>
): BarsConfig<Datum, TCategoricalValue, SimpleBarsLayout> {
  const {
    dimensions,
    categorical,
    color,
    quantitativeValues,
    hasNegativeValues,
  } = resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    categorical,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues
    ),
    valueIndices: getFirstIndexPerCategoricalValue(categorical),
    hasNegativeValues,
    barKey: (i) => `${categorical.values[i]}`,
    layout: { kind: 'simple' },
  };
}

function getFirstIndexPerCategoricalValue<TCategoricalValue extends DataValue>(
  categorical: ResolvedCategoricalChartPosition<TCategoricalValue>
): number[] {
  return categorical.values
    .map((_, i) => i)
    .filter(
      (i) =>
        categorical.domainIncludes(categorical.values[i]) &&
        categorical.values.indexOf(categorical.values[i]) === i
    );
}
