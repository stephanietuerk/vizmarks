import { isDevMode } from '@angular/core';
import { InternSet } from 'd3';
import { DataValue } from '../../../core/types/values';
import {
  OrdinalChartMultipleSpec,
  ResolvedOrdinalChartMultiple,
} from './ordinal-chart-multiple-spec';

/**
 * Returns whether the datum at an index is in some chart of a set: whether its `multiples`
 *  value is in the `multiples` domain. A domain taken from the data comes from these datums.
 *
 * Returns undefined, which counts every datum, if there is no `multiples` dimension or the user
 *  set no `multiples` domain, since then every datum is in some chart.
 */
export function getIsInSomeChart<Datum>(
  spec: OrdinalChartMultipleSpec<Datum, DataValue> | undefined,
  multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined
): ((i: number) => boolean) | undefined {
  if (!spec?.domain || !multiples) {
    return undefined;
  }
  return (i) => multiples.domainIncludes(multiples.values[i]);
}

/**
 * Returns whether the datum at an index is among the datums of the chart whose value is
 *  `multiple`. Values compare as in an `InternSet`, so Dates compare by time.
 *
 * With no `multiples` dimension every datum is in the chart, whatever `multiple` is. With a
 *  `multiples` dimension, no datum is in a chart that has no value or whose value is not in the
 *  `multiples` domain.
 */
export function getIsInChart(
  multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined,
  multiple: DataValue | undefined
): (i: number) => boolean {
  if (!multiples) {
    return () => true;
  }
  if (multiple === undefined || !multiples.domainIncludes(multiple)) {
    return () => false;
  }
  const chartValue = new InternSet<DataValue>([multiple]);
  return (i) => chartValue.has(multiples.values[i]);
}

/** Whether two chart values are the same, as values compare in an `InternSet`. */
export function isSameChartMultiple(
  a: DataValue | undefined,
  b: DataValue | undefined
): boolean {
  return new InternSet<DataValue | undefined>([a]).has(b);
}

/**
 * In development mode, logs a message for a chart value that cannot select the datums of a
 *  config's `multiples` dimension: an error for a chart with no value, and a warning for a value
 *  that is not in the `multiples` domain. Logs nothing for a config with no `multiples`
 *  dimension.
 *
 * @param componentName The name of the marks component, for the message.
 */
export function reportChartMultipleMistakes(
  componentName: string,
  multiples: ResolvedOrdinalChartMultiple<DataValue> | undefined,
  multiple: DataValue | undefined
): void {
  if (!multiples || !isDevMode()) {
    return;
  }
  if (multiple === undefined) {
    console.error(
      `[${componentName}] The config has a \`multiples\` dimension, but its chart has no \`[multiple]\`, so the marks draw nothing. Give each chart the value whose datums it draws, for example \`@for (value of config.multiples.domain; track value) { <vic-xy-chart [multiple]="value"> ... }\`, or remove \`multiples\` from the config to draw all of the data in one chart.`
    );
  } else if (!multiples.domainIncludes(multiple)) {
    console.warn(
      `[${componentName}] The chart's \`[multiple]\` value, ${String(multiple)}, is not in the domain of the config's \`multiples\` dimension, so the marks draw no datums in this chart. Give the chart a value of \`config.multiples.domain\`.`
    );
  }
}
