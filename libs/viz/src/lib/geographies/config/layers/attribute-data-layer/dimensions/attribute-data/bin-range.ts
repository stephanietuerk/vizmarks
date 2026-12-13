import { InterpolatorFactory, range, scaleLinear } from 'd3';

/**
 * Creates one range value per bin from the given values. If there are more bins than values, the
 *  values are spread evenly across the bins and interpolated between. If there are fewer, only the
 *  first values are used, one per bin.
 */
export function createBinRange<RangeValue extends string | number>(
  values: RangeValue[],
  numBins: number,
  interpolator: InterpolatorFactory<RangeValue, RangeValue>
): RangeValue[] {
  if (values.length === 1) {
    return range(numBins).map(() => values[0]);
  }
  const usedValues = values.slice(0, numBins);
  const binsPerValue = (numBins - 1) / (usedValues.length - 1);
  const scale = scaleLinear<RangeValue>()
    .domain(usedValues.map((_, i) => i * binsPerValue))
    .range(usedValues)
    .interpolate(interpolator);
  return range(numBins).map((i) => scale(i));
}
