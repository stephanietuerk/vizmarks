import { DataValue, NumberValue } from '../../core/types/values';
import { isNumber } from '../../core/utilities/type-guards';
import {
  getNumberValues,
  resolveQuantitativeChartPosition,
} from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import {
  ResolvedOrdinalChartPosition,
  resolveOrdinalChartPosition,
} from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-spec';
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
export interface BarsCategories<TOrdinalValue extends DataValue> {
  readonly dimensions: BarsDimensions;
  readonly ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  readonly quantitativeValues: readonly NumberValue[];
  readonly hasNegativeValues: boolean;
}

export function resolveBarsCategories<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue>
): BarsCategories<TOrdinalValue> {
  const dimensions =
    spec.orientation === 'horizontal'
      ? HORIZONTAL_BARS_DIMENSIONS
      : VERTICAL_BARS_DIMENSIONS;
  const quantitativeValues = getNumberValues(spec.quantitative, spec.data);
  return {
    dimensions,
    ordinal: resolveOrdinalChartPosition(spec.ordinal, spec.data, {
      reverseDomain: dimensions.isHorizontal,
    }),
    color: resolveCategoricalVisualValue(spec.color, spec.data, 'Color'),
    quantitativeValues,
    hasNegativeValues: quantitativeValues.some(
      (value) => isNumber(value) && value < 0
    ),
  };
}

/** Returns the indices of the data whose ordinal value and category are both in their domains. */
export function getIndicesInBothDomains<TOrdinalValue extends DataValue>(
  ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>,
  color: ResolvedCategoricalVisualValue<string, string>
): number[] {
  return ordinal.values
    .map((_, i) => i)
    .filter(
      (i) =>
        ordinal.domainIncludes(ordinal.values[i]) &&
        color.domainIncludes(color.values[i])
    );
}

/** Returns the key of a bar in a layout where bars of several categories share an ordinal value. */
export function getCategoryBarKey<TOrdinalValue extends DataValue>(
  ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>,
  color: ResolvedCategoricalVisualValue<string, string>
): (i: number) => string {
  return (i) => `${color.values[i]}-${ordinal.values[i]}`;
}

export function resolveSimpleBars<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue, SimpleBarsLayoutSpec>
): BarsConfig<Datum, TOrdinalValue, SimpleBarsLayout> {
  const { dimensions, ordinal, color, quantitativeValues, hasNegativeValues } =
    resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    ordinal,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues
    ),
    hasNegativeValues,
    barKey: (i) => `${ordinal.values[i]}`,
    layout: { kind: 'simple' },
  };
}

/**
 * Returns the indices of the datums of one chart that have a bar. Indices are indices into the
 *  config's data.
 *
 * Simple bars have one bar for each ordinal value: the first datum with that value. Grouped
 *  and stacked bars have a bar for each datum whose ordinal value and category are both in
 *  their domains.
 *
 * `multiple` is the chart's value, or undefined for all the data. A config has no `multiples`
 *  dimension, so every chart has all of its data, whatever `multiple` is.
 */
export function getBarsValueIndices<Datum, TOrdinalValue extends DataValue>(
  config: BarsConfig<Datum, TOrdinalValue>,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  multiple: DataValue | undefined
): number[] {
  return config.layout.kind === 'simple'
    ? getFirstIndexPerOrdinalValue(config.ordinal)
    : getIndicesInBothDomains(config.ordinal, config.color);
}

function getFirstIndexPerOrdinalValue<TOrdinalValue extends DataValue>(
  ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>
): number[] {
  return ordinal.values
    .map((_, i) => i)
    .filter(
      (i) =>
        ordinal.domainIncludes(ordinal.values[i]) &&
        ordinal.values.indexOf(ordinal.values[i]) === i
    );
}
