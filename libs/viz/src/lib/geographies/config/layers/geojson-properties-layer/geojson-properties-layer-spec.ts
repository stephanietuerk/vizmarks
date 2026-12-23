import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { FillUtilities } from '../../../../core/utilities/fill-utilities';
import {
  CategoricalVisualValueSpec,
  resolveCategoricalVisualValue,
  ResolvedCategoricalVisualValue,
} from '../../../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { FillDefinition } from '../../../../fill-definitions/fill-definitions';
import { GeographiesFeature } from '../../../geographies-feature';
import {
  GeographiesLayerSpecBase,
  ResolvedGeographiesLayerBase,
} from '../geographies-layer/geographies-layer-spec';

/** What the user asked for of a layer that is drawn from geojson alone, with no attribute data. */
export interface GeojsonPropertiesLayerSpec<
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends GeographiesLayerSpecBase<TProperties, TGeometry> {
  readonly kind: 'geojsonProperties';
  readonly fill: CategoricalVisualValueSpec<
    GeographiesFeature<TProperties, TGeometry>,
    string,
    string
  >;
  /** Win over `fill`. If several apply to a feature, the last one is used. */
  readonly customFills:
    | readonly FillDefinition<GeographiesFeature<TProperties, TGeometry>>[]
    | undefined;
}

/** What is derived from a `GeojsonPropertiesLayerSpec` and its geographies. */
export interface ResolvedGeojsonPropertiesLayer<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends ResolvedGeographiesLayerBase<Datum, TProperties, TGeometry> {
  readonly kind: 'geojsonProperties';
  readonly spec: GeojsonPropertiesLayerSpec<TProperties, TGeometry>;
  readonly fillDimension: ResolvedCategoricalVisualValue<string, string>;
}

/**
 * @param id The position of the layer in the config's `layers`.
 */
export function resolveGeojsonPropertiesLayer<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(
  spec: GeojsonPropertiesLayerSpec<TProperties, TGeometry>,
  id: number,
  featureIndexAccessor: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => string
): ResolvedGeojsonPropertiesLayer<Datum, TProperties, TGeometry> {
  const fillDimension = resolveCategoricalVisualValue(
    spec.fill,
    spec.geographies,
    'Fill'
  );
  // The scale is called with the feature's index, not with the value of the fill dimension.
  const fill = (feature: GeographiesFeature<TProperties, TGeometry>): string =>
    FillUtilities.getFill(
      feature,
      fillDimension.scale(featureIndexAccessor(feature)),
      spec.customFills
    );
  return {
    kind: 'geojsonProperties',
    id,
    spec,
    fillDimension,
    fill,
    tooltipData: (feature) => ({
      datum: undefined,
      geography: featureIndexAccessor(feature),
      attributeValue: undefined,
      color: fill(feature),
    }),
  };
}
