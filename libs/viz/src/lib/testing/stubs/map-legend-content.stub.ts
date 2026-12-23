/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  ResolvedAttributeDimension,
  ResolvedQuantitativeAttributeDimension,
} from '../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';
import { MapLegend } from '../../map-legend/map-legend-base';

export class MapLegendContentStub extends MapLegend<ResolvedAttributeDimension> {
  getNumberValues(
    config: ResolvedQuantitativeAttributeDimension
  ): readonly number[] {
    return [1, 12];
  }

  getLeftOffset(values: string[]): number {
    return 12;
  }
}
