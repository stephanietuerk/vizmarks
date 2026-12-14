import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { Stroke } from '../../../../stroke/stroke';
import { GeographiesFeature } from '../../../geographies-feature';
import { GeographiesLabels } from '../labels/geographies-labels';

/** What the spec of every layer of a geographies config holds. */
export interface GeographiesLayerSpecBase<
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly enableEventActions: boolean;
  readonly featureClass: (properties: TProperties) => string;
  readonly geographies: readonly GeographiesFeature<TProperties, TGeometry>[];
  readonly labels: GeographiesLabels<TProperties, TGeometry> | undefined;
  readonly stroke: Stroke;
}

export interface GeographiesTooltipDatum<Datum> {
  attributeValue?: string;
  color: string;
  datum?: Datum;
  geography: string;
}

/** What every resolved layer of a geographies config holds. */
export interface ResolvedGeographiesLayerBase<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> {
  /** The position of the layer in the config's `layers`, which is also the order it is drawn in. */
  readonly id: number;
  readonly fill: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => string;
  readonly tooltipData: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => GeographiesTooltipDatum<Datum>;
}
