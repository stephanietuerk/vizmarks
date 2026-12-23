import { ScaleContinuousNumeric } from 'd3';
import { ValueExtent } from '../../../../core/types/values';

export enum DomainPaddingType {
  roundUp = 'roundUp',
  roundInterval = 'roundInterval',
  percentOver = 'percentOver',
  numPixels = 'numPixels',
}

export type ContinuousNumericScaleFn = (
  domain?: Iterable<number>,
  range?: Iterable<number>
) => ScaleContinuousNumeric<number, number>;

export interface PaddedDomainArguments {
  /** The end of the domain to pad. */
  value: number;
  /** Which end of the domain `value` is. */
  valueType: keyof typeof ValueExtent;
  scaleFn: ContinuousNumericScaleFn;
  /** The domain to pad, as [min, max]. */
  unpaddedDomain: [number, number];
  /** The pixels that `unpaddedDomain` maps to. */
  dimensionRange: [number, number];
}

export abstract class DomainPadding {
  abstract getPaddedValue(args: PaddedDomainArguments): number;

  /**
   * Returns the domain with its ends moved away from zero. If both ends are on the same side of zero, only the end farther from it is moved.
   *
   * The padded domain runs in the same direction as `unpaddedDomain`.
   */
  getPaddedDomain(
    unpaddedDomain: [number, number],
    scaleFn: ContinuousNumericScaleFn,
    dimensionRange: [number, number]
  ): [number, number] {
    const [min, max] = unpaddedDomain;
    if (min > max) {
      const [paddedMin, paddedMax] = this.getPaddedDomain([max, min], scaleFn, [
        dimensionRange[1],
        dimensionRange[0],
      ]);
      return [paddedMax, paddedMin];
    }
    const shared = { scaleFn, unpaddedDomain, dimensionRange };
    const minArgs: PaddedDomainArguments = {
      ...shared,
      value: min,
      valueType: 'min',
    };
    const maxArgs: PaddedDomainArguments = {
      ...shared,
      value: max,
      valueType: 'max',
    };
    if (min >= 0) {
      return [min, this.getPaddedValue(maxArgs)];
    }
    if (max <= 0) {
      return [this.getPaddedValue(minArgs), max];
    }
    return this.getPaddedDomainForPositiveAndNegativeValues(minArgs, maxArgs);
  }

  protected getPaddedDomainForPositiveAndNegativeValues(
    minArgs: PaddedDomainArguments,
    maxArgs: PaddedDomainArguments
  ): [number, number] {
    return [this.getPaddedValue(minArgs), this.getPaddedValue(maxArgs)];
  }
}
