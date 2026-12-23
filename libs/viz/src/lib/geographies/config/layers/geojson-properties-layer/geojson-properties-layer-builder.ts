import { safeAssign } from 'vizmarks-app-kit';
import { schemeTableau10 } from 'd3';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { CategoricalVisualValueDimensionBuilder } from '../../../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { FillDefinition } from '../../../../fill-definitions/fill-definitions';
import { GeographiesFeature } from '../../../geographies-feature';
import { GeographiesLayerBuilder } from '../geographies-layer/geographies-layer-builder';
import { GeojsonPropertiesLayerSpec } from './geojson-properties-layer-spec';

const DEFAULT = {
  _class: () => '',
  _enableEventActions: false,
};

export class GeographiesGeojsonPropertiesLayerBuilder<
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends GeographiesLayerBuilder<TProperties, TGeometry> {
  private fillBuilder: CategoricalVisualValueDimensionBuilder<
    GeographiesFeature<TProperties, TGeometry>,
    string,
    string
  >;
  private _customFills: FillDefinition<
    GeographiesFeature<TProperties, TGeometry>
  >[];

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL: Set a fill color or function that yields a color for all geographies in the layer.
   *
   * If a string is provided, all geographies will be filled with that color.
   *
   * Otherwise, you can use this method to specify how each geography should be filled based on the properties of the geojson feature.
   */
  fill(fill: null): this;
  fill(fill: string): this;
  fill(
    fill: (
      fill: CategoricalVisualValueDimensionBuilder<
        GeographiesFeature<TProperties, TGeometry>,
        string,
        string
      >
    ) => void
  ): this;
  fill(
    fill:
      | string
      | null
      | ((
          fill: CategoricalVisualValueDimensionBuilder<
            GeographiesFeature<TProperties, TGeometry>,
            string,
            string
          >
        ) => void)
  ): this {
    this.initFillBuilder();

    if (fill === null) {
      this.fillBuilder.valueAccessor(() => null).range(['None']);
      return this;
    }

    if (typeof fill === 'string') {
      this.fillBuilder.valueAccessor(() => null).range([fill]);
    } else {
      fill(this.fillBuilder);
    }
    return this;
  }

  customFills(
    customFills: FillDefinition<GeographiesFeature<TProperties, TGeometry>>[]
  ): this {
    this._customFills = customFills;
    return this;
  }

  private initFillBuilder(): void {
    this.fillBuilder = new CategoricalVisualValueDimensionBuilder();
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): GeojsonPropertiesLayerSpec<TProperties, TGeometry> {
    this.validateBuilder();
    return {
      kind: 'geojsonProperties',
      marksClass: 'vic-geographies-geojson-properties-layer',
      customFills: this._customFills,
      featureClass: this._class,
      enableEventActions: this._enableEventActions,
      fill: this.fillBuilder._build('Fill', {
        range: schemeTableau10,
        valueAccessor: () => '',
      }),
      geographies: this._geographies,
      labels: this.labelsBuilder?._build(),
      mixBlendMode: this._mixBlendMode,
      stroke: this.strokeBuilder._build(),
    };
  }

  validateBuilder(): void {
    if (!this.fillBuilder) {
      this.initFillBuilder();
    }
    if (!this.strokeBuilder) {
      this.initStrokeBuilder();
    }
  }
}
