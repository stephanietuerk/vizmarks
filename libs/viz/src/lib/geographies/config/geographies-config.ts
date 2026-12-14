import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { GeographiesSpec } from './geographies-spec';
import { ResolvedAttributeDataLayer } from './layers/attribute-data-layer/attribute-data-layer-spec';
import { ResolvedGeojsonPropertiesLayer } from './layers/geojson-properties-layer/geojson-properties-layer-spec';

export type ResolvedGeographiesLayer<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> =
  | ResolvedAttributeDataLayer<Datum, TProperties, TGeometry>
  | ResolvedGeojsonPropertiesLayer<Datum, TProperties, TGeometry>;

/**
 * What a geographies component draws: the user's spec, and everything that is derived from the
 *  spec's data and geographies. Made in one step by `getConfig()` and never changed. To change a
 *  chart, make a new config.
 */
export interface GeographiesConfig<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> {
  readonly spec: GeographiesSpec<Datum, TProperties, TGeometry>;
  /** In the order they are drawn: the attribute data layer, if there is one, then the geojson properties layers. */
  readonly layers: readonly ResolvedGeographiesLayer<
    Datum,
    TProperties,
    TGeometry
  >[];
  /** The layer that the chart's legend describes. Also in `layers`. */
  readonly attributeDataLayer:
    ResolvedAttributeDataLayer<Datum, TProperties, TGeometry> | undefined;
}
