import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { NumberValue } from '../core/types/values';
import { MarkRecord } from '../interaction/mark-record';
import { MarkDescription } from '../interaction/mark-record-parts';
import { ResolvedGeographiesLayer } from './config/geographies-config';
import { GeographiesFeature } from './geographies-feature';

/**
 * The values of the dimensions of geographies. `geography` is what the `featureIndexAccessor`
 *  of the config returns. `attribute` is a string if the attribute data have categorical bins,
 *  and otherwise a number. It is undefined if the geography has no row in the data, or is in a
 *  geojson properties layer.
 */
export interface GeographyValues {
  readonly attribute: string | NumberValue;
  readonly geography: string;
}

/**
 * Describes one geography.
 *
 * `bounds` is the bounding box of the geography, and `anchor` the center of the box. `group` holds
 *  the record of the geography alone. A geography that has no row in the data, or is in a geojson
 *  properties layer, has an undefined `datum` and a negative `index`.
 */
export interface GeographyRecord<
  Datum,
  TProperties extends GeoJsonProperties = GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends MarkRecord<Datum | undefined, GeographyValues> {
  /** The geojson feature that the geography is drawn from, whether or not it has a row. */
  readonly feature: GeographiesFeature<TProperties, TGeometry>;
  readonly group: readonly GeographyRecord<Datum, TProperties, TGeometry>[];
}

/** Describes a geography of a layer. */
export function getGeographyDescription<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(
  layer: ResolvedGeographiesLayer<Datum, TProperties, TGeometry>,
  feature: GeographiesFeature<TProperties, TGeometry>,
  index: number
): MarkDescription<GeographyRecord<Datum>> {
  const { attributeValue, color, datum, geography } =
    layer.tooltipData(feature);
  const attribute =
    layer.kind === 'attributeData' && datum !== undefined
      ? layer.spec.attributeDimension.valueAccessor(datum)
      : undefined;
  return {
    color,
    datum,
    formatted: { attribute: attributeValue ?? '', geography },
    index,
    values: { attribute, geography },
  };
}
