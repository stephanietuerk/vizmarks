import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Orientation } from '../../core/types/layout';
import { getInvertExtent } from '../../core/types/scale';
import { BinStrategy } from '../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-enums';
import {
  ResolvedBinnedAttributeDimension,
  ResolvedQuantitativeAttributeDimension,
} from '../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';
import { ResolvedCategoricalBins } from '../../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-spec';
import { MapLegend } from '../map-legend-base';

@Component({
  selector: 'vic-discontinuous-legend',
  templateUrl: './discontinuous-legend.component.html',
  styleUrls: ['./discontinuous-legend.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule],
})
export class DiscontinuousLegendComponent extends MapLegend<
  ResolvedCategoricalBins | ResolvedBinnedAttributeDimension
> {
  getNumberValues(
    config: ResolvedQuantitativeAttributeDimension
  ): readonly number[] {
    if (config.binType === BinStrategy.customBreaks) {
      return config.breakValues;
    }
    return [
      ...new Set(
        config.range
          .flatMap((color) => getInvertExtent(config.scale, color))
          .filter((value) => value !== undefined)
      ),
    ];
  }

  getLeftOffset(values: string[]): number {
    if (this.orientation === Orientation.horizontal) {
      const colorHalfWidth = this.width / (values.length * 2);
      if (colorHalfWidth > this.largerValueSpace) {
        return (colorHalfWidth - this.startValueSpace) * -1;
      } else {
        return (this.largerValueSpace - this.startValueSpace) * -1;
      }
    } else {
      return 0;
    }
  }
}
