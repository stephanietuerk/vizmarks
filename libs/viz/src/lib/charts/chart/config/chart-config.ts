import { safeAssign } from 'vizmarks-app-kit';
import { ElementSpacing } from '../../../core/types/layout';
import { ScalingStrategy } from './chart-builder';

export class ChartConfig {
  aspectRatio: number | null;
  height: number | null;
  isFixedHeight: boolean;
  margin: ElementSpacing;
  minWidth: number | null;
  scalingStrategy: ScalingStrategy;
  transitionDuration: number;
  width: number | null;
  viewBoxX: number;
  viewBoxY: number;

  constructor(config: ChartConfig) {
    safeAssign(this, config);
  }
}
