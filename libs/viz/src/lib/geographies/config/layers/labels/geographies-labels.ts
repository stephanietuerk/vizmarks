import type * as CSSType from 'csstype';
import { GeoPath, GeoProjection, ScaleLinear } from 'd3';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { Position } from '../../../../core/types/layout';
import { ColorUtilities } from '../../../../core/utilities/colors';
import { GeographiesFeature } from '../../../geographies-feature';
import {
  GeographiesLabelsColorOptions,
  GeographiesLabelsFontWeightOptions,
} from './geographies-labels-options';

/**
 * The labels of the geographies in a layer, as made by a geographies labels builder.
 *
 * The generic parameters are the same as those in `GeographiesConfig`.
 */
export interface GeographiesLabels<
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> {
  readonly alignmentBaseline: CSSType.Property.AlignmentBaseline;
  readonly color: GeographiesLabelsColorOptions | CSSType.Property.Fill;
  readonly cursor: CSSType.Property.Cursor;
  readonly display: (featureIndex: string) => boolean;
  readonly dominantBaseline: CSSType.Property.DominantBaseline;
  readonly fontScale: ScaleLinear<number, number, never>;
  readonly fontWeight:
    GeographiesLabelsFontWeightOptions | CSSType.Property.FontWeight;
  readonly pointerEvents: CSSType.Property.PointerEvents;
  readonly position: (
    d: GeographiesFeature<TProperties, TGeometry>,
    path: GeoPath,
    projection: GeoProjection
  ) => Position;
  readonly textAnchor: CSSType.Property.TextAnchor;
  readonly valueAccessor: (
    feature: GeographiesFeature<TProperties, TGeometry>
  ) => string;
}

/** Returns the color of the label of a geography that has the given fill. */
export function getGeographyLabelColor(
  color: GeographiesLabelsColorOptions | CSSType.Property.Fill,
  geographyFill: string
): CSSType.Property.Fill {
  if (typeof color === 'string') {
    return color;
  }
  return isPatternFill(geographyFill)
    ? (color.pattern ?? color.default)
    : getContrastColor(color, geographyFill);
}

/**
 * Returns the font weight of the label of a geography that has the given fill. If there are
 *  options for both weight and color, the label has the weight that goes with its color.
 */
export function getGeographyLabelFontWeight(
  fontWeight: GeographiesLabelsFontWeightOptions | CSSType.Property.FontWeight,
  color: GeographiesLabelsColorOptions | CSSType.Property.Fill,
  geographyFill: string
): CSSType.Property.FontWeight {
  if (!isFontWeightOptions(fontWeight)) {
    return fontWeight;
  }
  if (isPatternFill(geographyFill)) {
    return fontWeight.pattern ?? fontWeight.default;
  }
  return typeof color === 'string' ||
    getContrastColor(color, geographyFill) === color.default
    ? fontWeight.default
    : fontWeight.contrastAlternative;
}

function isFontWeightOptions(
  fontWeight: GeographiesLabelsFontWeightOptions | CSSType.Property.FontWeight
): fontWeight is GeographiesLabelsFontWeightOptions {
  return typeof fontWeight === 'object' && fontWeight !== null;
}

function isPatternFill(fill: string): boolean {
  return fill.startsWith('url');
}

function getContrastColor(
  color: GeographiesLabelsColorOptions,
  geographyFill: string
): CSSType.Property.Fill {
  return ColorUtilities.getHigherContrastColorForBackground(
    geographyFill,
    color.default,
    color.contrastAlternative
  );
}
