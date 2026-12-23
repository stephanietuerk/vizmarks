import { scaleBand } from 'd3';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import { BarsLayout } from './config/bars-config';

/** Where bars sit inside the band of their categorical value. */
export interface BandSlots {
  /** The size of one bar along the categorical axis. */
  readonly size: number;
  /** Returns the distance from the start of the band to the bar of a category. */
  readonly offset: (category: string) => number;
}

/** Simple and stacked bars fill the band. Grouped bars divide it between their categories. */
export function getBandSlots<TCategoricalValue extends DataValue>(
  layout: BarsLayout<TCategoricalValue>,
  bandwidth: number,
  isHorizontal: boolean
): BandSlots {
  if (layout.kind !== 'grouped') {
    return { size: bandwidth, offset: () => 0 };
  }
  const groupScale = scaleBand(
    layout.groups,
    isHorizontal ? [bandwidth, 0] : [0, bandwidth]
  ).padding(layout.intraGroupPadding);
  return {
    size: groupScale.bandwidth(),
    offset: (category) => requirePosition(groupScale, category, 'Grouped Bars'),
  };
}
