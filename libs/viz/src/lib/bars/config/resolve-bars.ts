import { InternSet } from 'd3';
import { DataValue, NumberValue } from '../../core/types/values';
import { isNumber } from '../../core/utilities/type-guards';
import {
  getNumberValues,
  resolveQuantitativeChartPosition,
} from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import {
  getIsInChart,
  getIsInSomeChart,
} from '../../data-dimensions/ordinal/ordinal-chart-multiple/chart-multiple-datums';
import {
  ResolvedOrdinalChartMultiple,
  resolveOrdinalChartMultiple,
} from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
import {
  ResolvedOrdinalChartPosition,
  resolveOrdinalChartPosition,
} from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-spec';
import { getValuesForDomain } from '../../data-dimensions/values-for-domain';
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

/** What every layout derives from a spec in the same way, before it finds its own datums and domain. */
export interface BarsCategories<TOrdinalValue extends DataValue> {
  readonly dimensions: BarsDimensions;
  readonly ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>;
  readonly color: ResolvedCategoricalVisualValue<string, string>;
  readonly quantitativeValues: readonly NumberValue[];
  readonly hasNegativeValues: boolean;
  readonly multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined;
  /**
   * Whether the datum at an index is in some chart of a set, or undefined if every datum is.
   *  The quantitative domain comes from these datums.
   */
  readonly isInSomeChart: ((i: number) => boolean) | undefined;
}

/**
 * With a `multiples` dimension, the domains that come from the data, and `hasNegativeValues`,
 *  come from the datums that are in some chart of the set.
 */
export function resolveBarsCategories<Datum, TOrdinalValue extends DataValue>(
  spec: BarsSpec<Datum, TOrdinalValue>
): BarsCategories<TOrdinalValue> {
  const dimensions =
    spec.orientation === 'horizontal'
      ? HORIZONTAL_BARS_DIMENSIONS
      : VERTICAL_BARS_DIMENSIONS;
  const multiples =
    spec.multiples && resolveOrdinalChartMultiple(spec.multiples, spec.data);
  const isInSomeChart = getIsInSomeChart(spec.multiples, multiples);
  const quantitativeValues = getNumberValues(spec.quantitative, spec.data);
  return {
    dimensions,
    ordinal: resolveOrdinalChartPosition(spec.ordinal, spec.data, {
      reverseDomain: dimensions.isHorizontal,
      countsForDomain: isInSomeChart,
    }),
    color: resolveCategoricalVisualValue(
      spec.color,
      spec.data,
      'Color',
      isInSomeChart
    ),
    quantitativeValues,
    hasNegativeValues: getValuesForDomain(
      quantitativeValues,
      isInSomeChart
    ).some((value) => isNumber(value) && value < 0),
    multiples,
    isInSomeChart,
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
  const {
    dimensions,
    ordinal,
    color,
    quantitativeValues,
    hasNegativeValues,
    multiples,
    isInSomeChart,
  } = resolveBarsCategories(spec);
  return {
    spec,
    dimensions,
    ordinal,
    color,
    quantitative: resolveQuantitativeChartPosition(
      spec.quantitative,
      quantitativeValues,
      undefined,
      isInSomeChart
    ),
    hasNegativeValues,
    barKey: (i) => `${ordinal.values[i]}`,
    layout: { kind: 'simple' },
    multiples,
  };
}

/**
 * Returns the indices of the datums of one chart that have a bar. Indices are indices into the
 *  config's data.
 *
 * Simple bars have one bar for each ordinal value: the first datum with that value among the
 *  chart's datums. Ordinal values compare as in an `InternSet`, so Dates compare by time.
 *  Grouped and stacked bars have a bar for each of the chart's datums whose ordinal value and
 *  category are both in their domains.
 *
 * `multiple` is the chart's value. With a `multiples` dimension, the chart's datums are those
 *  whose `multiples` value equals it, and there are none if it is undefined or not in the
 *  `multiples` domain. With no `multiples` dimension, which stacked bars never have, every
 *  chart has all of the data, whatever `multiple` is.
 */
export function getBarsValueIndices<Datum, TOrdinalValue extends DataValue>(
  config: BarsConfig<Datum, TOrdinalValue>,
  multiple: DataValue | undefined
): number[] {
  const isInChart = getIsInChart(config.multiples, multiple);
  return config.layout.kind === 'simple'
    ? getFirstIndexPerOrdinalValue(config.ordinal, isInChart)
    : getIndicesInBothDomains(config.ordinal, config.color).filter(isInChart);
}

function getFirstIndexPerOrdinalValue<TOrdinalValue extends DataValue>(
  ordinal: ResolvedOrdinalChartPosition<TOrdinalValue>,
  isInChart: (i: number) => boolean
): number[] {
  const found = new InternSet<TOrdinalValue>();
  return ordinal.values
    .map((_, i) => i)
    .filter((i) => {
      const value = ordinal.values[i];
      if (!isInChart(i) || !ordinal.domainIncludes(value) || found.has(value)) {
        return false;
      }
      found.add(value);
      return true;
    });
}
