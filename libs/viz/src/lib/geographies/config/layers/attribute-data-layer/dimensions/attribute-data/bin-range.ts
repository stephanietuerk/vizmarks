import { InterpolatorFactory, range, scaleLinear } from 'd3';

/**
 * Creates one color per bin from the given colors. If there are more bins than colors, the
 *  colors are spread evenly across the bins and interpolated between. If there are fewer, only the
 *  first colors are used, one per bin.
 */
export function createBinRange(
  colors: string[],
  numBins: number,
  interpolator: InterpolatorFactory<string, string>
): string[] {
  if (colors.length === 1) {
    return range(numBins).map(() => colors[0]);
  }
  const usedColors = colors.slice(0, numBins);
  const binsPerColor = (numBins - 1) / (usedColors.length - 1);
  const scale = scaleLinear<string>()
    .domain(usedColors.map((_, i) => i * binsPerColor))
    .range(usedColors)
    .interpolate(interpolator);
  return range(numBins).map((i) => scale(i));
}
