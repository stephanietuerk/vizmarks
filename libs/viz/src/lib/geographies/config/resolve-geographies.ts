import { GeoJsonProperties, Geometry } from 'geojson';
import { GeographiesConfig } from './geographies-config';
import { GeographiesSpec } from './geographies-spec';
import { resolveAttributeDataLayer } from './layers/attribute-data-layer/attribute-data-layer-spec';
import { resolveGeojsonPropertiesLayer } from './layers/geojson-properties-layer/geojson-properties-layer-spec';

export function resolveGeographies<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(
  spec: GeographiesSpec<Datum, TProperties, TGeometry>
): GeographiesConfig<Datum, TProperties, TGeometry> {
  const attributeDataLayer = spec.attributeDataLayer
    ? resolveAttributeDataLayer(
        spec.attributeDataLayer,
        0,
        spec.featureIndexAccessor
      )
    : undefined;
  const attributeDataLayers = attributeDataLayer ? [attributeDataLayer] : [];
  const geojsonPropertiesLayers = spec.geojsonPropertiesLayers.map((layer, i) =>
    resolveGeojsonPropertiesLayer<Datum, TProperties, TGeometry>(
      layer,
      attributeDataLayers.length + i,
      spec.featureIndexAccessor
    )
  );
  return {
    spec,
    layers: [...attributeDataLayers, ...geojsonPropertiesLayers],
    attributeDataLayer,
  };
}
