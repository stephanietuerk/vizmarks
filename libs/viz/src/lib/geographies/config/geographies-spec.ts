import {
  ExtendedFeature,
  ExtendedFeatureCollection,
  ExtendedGeometryCollection,
  GeoGeometryObjects,
  GeoProjection,
} from 'd3';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { GeographiesFeature } from '../geographies-feature';
import { AttributeDataLayerSpec } from './layers/attribute-data-layer/attribute-data-layer-spec';
import { GeojsonPropertiesLayerSpec } from './layers/geojson-properties-layer/geojson-properties-layer-spec';

/**
 * What the user asked for, as made by a geographies config builder. Never changed after it is
 *  made, except for `projection`.
 */
export interface GeographiesSpec<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly boundary:
    | ExtendedFeature
    | ExtendedFeatureCollection
    | GeoGeometryObjects
    | ExtendedGeometryCollection;
  readonly featureIndexAccessor: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => string;
  /** The component fits this to the size of the chart. D3 does that by changing the projection itself. */
  readonly projection: GeoProjection;
  readonly attributeDataLayer:
    AttributeDataLayerSpec<Datum, TProperties, TGeometry> | undefined;
  readonly geojsonPropertiesLayers: readonly GeojsonPropertiesLayerSpec<
    TProperties,
    TGeometry
  >[];
}
