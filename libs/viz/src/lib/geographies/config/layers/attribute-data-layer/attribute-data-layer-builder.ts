import { safeAssign } from 'vizmarks-app-kit';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { FillDefinition } from '../../../../fill-definitions/fill-definitions';
import { GeographiesLayerBuilder } from '../geographies-layer/geographies-layer-builder';
import { AttributeDataLayerSpec } from './attribute-data-layer-spec';
import { CategoricalBinsBuilder } from './dimensions/categorical-bins/categorical-bins-builder';
import { CustomBreaksBinsAttributeDataDimensionBuilder } from './dimensions/custom-breaks/custom-breaks-bins-builder';
import { EqualFrequenciesAttributeDataDimensionBuilder } from './dimensions/equal-frequencies-bins/equal-frequencies-bins-builder';
import { EqualValueRangesBinsBuilder } from './dimensions/equal-value-ranges-bins/equal-value-ranges-bins-builder';
import { NoBinsAttributeDataDimensionBuilder } from './dimensions/no-bins/no-bins-builder';

const DEFAULT = {
  _class: () => '',
  _enableEventActions: true,
};

export class GeographiesAttributeDataLayerBuilder<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
> extends GeographiesLayerBuilder<TProperties, TGeometry> {
  private _customFills: FillDefinition<Datum | undefined>[] | undefined;
  private _data: Datum[] | undefined;
  private _geographyIndexAccessor: ((d: Datum) => string) | undefined;

  private categoricalBinsBuilder: CategoricalBinsBuilder<Datum> | undefined;
  private customBreaksBinsBuilder:
    CustomBreaksBinsAttributeDataDimensionBuilder<Datum> | undefined;
  private equalFrequenciesBinsBuilder:
    EqualFrequenciesAttributeDataDimensionBuilder<Datum> | undefined;
  private equalValueRangesBinsBuilder:
    EqualValueRangesBinsBuilder<Datum> | undefined;
  private noBinsBuilder: NoBinsAttributeDataDimensionBuilder<Datum> | undefined;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Creates a configuration object that maps data to colors by categorical values.
   *
   * For example, if the data for a set of U.S. states had a string property, 'region', this could be used to color the states by region.
   */
  categoricalBins(
    bins: ((bins: CategoricalBinsBuilder<Datum>) => void) | null
  ): this {
    if (bins === null) {
      this.categoricalBinsBuilder = undefined;
      return this;
    }
    this.categoricalBinsBuilder = new CategoricalBinsBuilder<Datum>();
    bins(this.categoricalBinsBuilder);
    return this;
  }

  /**
   * OPTIONAL. Creates a configuration object that maps data to colors by custom breaks values for bins.
   */
  customBreaksBins(
    bins:
      | ((bins: CustomBreaksBinsAttributeDataDimensionBuilder<Datum>) => void)
      | null
  ): this {
    if (bins === null) {
      this.customBreaksBinsBuilder = undefined;
      return this;
    }
    this.customBreaksBinsBuilder =
      new CustomBreaksBinsAttributeDataDimensionBuilder();
    bins(this.customBreaksBinsBuilder);
    return this;
  }

  /**
   * REQUIRED. The data that will be used to color the geographies.
   */
  data(data: Datum[]): this {
    this._data = data;
    return this;
  }

  /**
   * OPTIONAL. Creates a configuration object that for creating a map without binning values.
   */
  noBins(
    bins: ((bins: NoBinsAttributeDataDimensionBuilder<Datum>) => void) | null
  ): this {
    if (bins === null) {
      this.noBinsBuilder = undefined;
      return this;
    }
    this.noBinsBuilder = new NoBinsAttributeDataDimensionBuilder();
    bins(this.noBinsBuilder);
    return this;
  }

  /**
   * OPTIONAL. Creates a configuration object that maps data to bins that each have the same size range.
   *
   * For example, bins may be, 0-10, 10-20, 20-30, etc.
   */
  equalValueRangesBins(
    bins: ((bins: EqualValueRangesBinsBuilder<Datum>) => void) | null
  ): this {
    if (bins === null) {
      this.equalValueRangesBinsBuilder = undefined;
      return this;
    }
    this.equalValueRangesBinsBuilder = new EqualValueRangesBinsBuilder();
    bins(this.equalValueRangesBinsBuilder);
    return this;
  }

  /**
   * OPTIONAL. Creates a configuration object that maps data to bins that contain an equal number of data observations.
   *
   * This is useful for creating quartiles, deciles, etc.
   */
  equalFrequenciesBins(
    bins:
      | ((bins: EqualFrequenciesAttributeDataDimensionBuilder<Datum>) => void)
      | null
  ): this {
    if (bins === null) {
      this.equalFrequenciesBinsBuilder = undefined;
      return this;
    }
    this.equalFrequenciesBinsBuilder =
      new EqualFrequenciesAttributeDataDimensionBuilder();
    bins(this.equalFrequenciesBinsBuilder);
    return this;
  }

  /**
   * OPTIONAL. Fills for geographies whose datum meets a condition, for example, a pattern. Win over the fills of the bins method.
   *
   * `shouldApply` is called with `undefined` for a geography that has no datum.
   */
  customFills(customFills: FillDefinition<Datum | undefined>[]): this {
    this._customFills = customFills;
    return this;
  }

  /**
   * REQUIRED. The accessor function that returns a value from a Datum that must match the value returned by featureIndexAccessor.
   */
  geographyIndexAccessor(accessor: (d: Datum) => string): this {
    this._geographyIndexAccessor = accessor;
    return this;
  }

  /**
   * @internal This method is not intended to be used by consumers of this library.
   */
  _build(): AttributeDataLayerSpec<Datum, TProperties, TGeometry> {
    if (!this._data) {
      throw new Error('Data must be provided');
    }
    if (!this._geographyIndexAccessor) {
      throw new Error('Geography index accessor must be provided');
    }
    return {
      kind: 'attributeData',
      marksClass: 'vic-geographies-attribute-data-layer',
      attributeDimension: this.getBinsBuilder()._build(),
      customFills: this._customFills,
      data: this._data,
      featureClass: this._class,
      enableEventActions: this._enableEventActions,
      geographies: this.getRequiredGeographies(),
      geographyIndexAccessor: this._geographyIndexAccessor,
      labels: this.labelsBuilder?._build(),
      mixBlendMode: this._mixBlendMode,
      stroke: this.buildStroke(),
    };
  }

  private getBinsBuilder() {
    const binsBuilders = [
      this.categoricalBinsBuilder,
      this.customBreaksBinsBuilder,
      this.equalFrequenciesBinsBuilder,
      this.equalValueRangesBinsBuilder,
      this.noBinsBuilder,
    ].filter((builder) => builder !== undefined);
    if (binsBuilders.length !== 1) {
      throw new Error(
        `Exactly one bin strategy must be provided. Currently, ${binsBuilders.length} are provided.`
      );
    }
    return binsBuilders[0];
  }
}
