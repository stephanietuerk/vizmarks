import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { FillUtilities } from '../../../../core/utilities/fill-utilities';
import { FillDefinition } from '../../../../fill-definitions/fill-definitions';
import { GeographiesFeature } from '../../../geographies-feature';
import {
  GeographiesLayerSpecBase,
  ResolvedGeographiesLayerBase,
} from '../geographies-layer/geographies-layer-spec';
import {
  AttributeDimensionSpec,
  resolveAttributeDimension,
  ResolvedAttributeDimension,
} from './dimensions/attribute-data/attribute-dimension-spec';

/** What the user asked for of a layer whose geographies are filled according to attribute data. */
export interface AttributeDataLayerSpec<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends GeographiesLayerSpecBase<TProperties, TGeometry> {
  readonly kind: 'attributeData';
  readonly data: readonly Datum[];
  /** Returns what the config's `featureIndexAccessor` returns for the geography that a datum belongs to. */
  readonly geographyIndexAccessor: (d: Datum) => string;
  readonly attributeDimension: AttributeDimensionSpec<Datum>;
  /**
   * Win over the fills of the attribute dimension. If several apply to a datum, the last one is
   *  used. Called with undefined for a geography that has no datum.
   */
  readonly customFills:
    readonly FillDefinition<Datum | undefined>[] | undefined;
}

/** What is derived from an `AttributeDataLayerSpec` and its data. */
export interface ResolvedAttributeDataLayer<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends ResolvedGeographiesLayerBase<Datum, TProperties, TGeometry> {
  readonly kind: 'attributeData';
  readonly spec: AttributeDataLayerSpec<Datum, TProperties, TGeometry>;
  /** Resolved with the data in `datumByGeography`, in order. */
  readonly attributeDimension: ResolvedAttributeDimension;
  /** The first datum for each geography. Any others for the same geography are not used. */
  readonly datumByGeography: ReadonlyMap<string, Datum>;
}

/**
 * @param id The position of the layer in the config's `layers`.
 */
export function resolveAttributeDataLayer<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(
  spec: AttributeDataLayerSpec<Datum, TProperties, TGeometry>,
  id: number,
  featureIndexAccessor: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => string
): ResolvedAttributeDataLayer<Datum, TProperties, TGeometry> {
  const datumByGeography = getDatumByGeography(spec);
  const attributeDimension = resolveAttributeDimension(
    spec.attributeDimension,
    [...datumByGeography.values()]
  );
  const rowByGeography = new Map(
    [...datumByGeography.keys()].map((geography, i) => [geography, i])
  );

  const getAttributeFill = (geography: string): string => {
    const i = rowByGeography.get(geography);
    return i === undefined
      ? attributeDimension.nullColor
      : attributeDimension.fillAt(i);
  };
  // If a geography has no datum, the user's format function is called with undefined.
  const getAttributeValue = (geography: string): string | undefined => {
    const i = rowByGeography.get(geography);
    return i === undefined
      ? spec.attributeDimension.formatFunction?.(undefined)
      : attributeDimension.displayValueAt(i);
  };

  return {
    kind: 'attributeData',
    id,
    spec,
    attributeDimension,
    datumByGeography,
    fill: (feature) => {
      const geography = featureIndexAccessor(feature);
      return FillUtilities.getFill(
        datumByGeography.get(geography),
        getAttributeFill(geography),
        spec.customFills
      );
    },
    tooltipData: (feature) => {
      const geography = featureIndexAccessor(feature);
      const datum = datumByGeography.get(geography);
      return {
        datum,
        geography,
        attributeValue: getAttributeValue(geography),
        color: getAttributeFill(geography),
      };
    },
  };
}

function getDatumByGeography<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(
  spec: AttributeDataLayerSpec<Datum, TProperties, TGeometry>
): ReadonlyMap<string, Datum> {
  const datumByGeography = new Map<string, Datum>();
  spec.data.forEach((d) => {
    const geography = spec.geographyIndexAccessor(d);
    if (!datumByGeography.has(geography)) {
      datumByGeography.set(geography, d);
    }
  });
  return datumByGeography;
}
