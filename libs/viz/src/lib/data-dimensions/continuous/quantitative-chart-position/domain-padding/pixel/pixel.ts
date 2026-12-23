import { safeAssign } from 'vizmarks-app-kit';
import {
  DomainPadding,
  DomainPaddingType,
  PaddedDomainArguments,
} from '../domain-padding';
import { PixelDomainPaddingOptions } from './pixel-options';

export class PixelDomainPadding
  extends DomainPadding
  implements PixelDomainPaddingOptions
{
  readonly numPixels: number;
  readonly type: DomainPaddingType.numPixels = DomainPaddingType.numPixels;

  constructor(options: PixelDomainPaddingOptions) {
    super();
    safeAssign(this, options);
    this.type = DomainPaddingType.numPixels;
  }

  getPaddedValue({
    value,
    valueType,
    scaleFn,
    unpaddedDomain,
    dimensionRange: [start, end],
  }: PaddedDomainArguments): number {
    // On the vertical axis, the range is [highValue, lowValue], i.e. [100, 0]
    const numPixels = start > end ? -this.numPixels : this.numPixels;
    if (value === 0) {
      return valueType === 'min' ? value - numPixels : value + numPixels;
    }
    const adjustedPixelRange =
      valueType === 'min' && value < 0
        ? [start + numPixels, end]
        : [start, end - numPixels];
    const scale = scaleFn(unpaddedDomain, adjustedPixelRange);
    return scale.invert(valueType === 'min' ? start : end);
  }

  protected override getPaddedDomainForPositiveAndNegativeValues({
    scaleFn,
    unpaddedDomain,
    dimensionRange: [start, end],
  }: PaddedDomainArguments): [number, number] {
    const numPixels = start > end ? -this.numPixels : this.numPixels;
    const scale = scaleFn(unpaddedDomain, [start + numPixels, end - numPixels]);
    return [scale.invert(start), scale.invert(end)];
  }
}
