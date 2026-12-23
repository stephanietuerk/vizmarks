import { Injectable } from '@angular/core';
import { schemeTableau10 } from 'd3';
import { DataValue } from '../../core/types/values';
import { FillDefinition } from '../../data-dimensions';
import { QuantitativeChartPositionDimensionBuilder } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-builder';
import { CategoricalChartPositionDimensionBuilder } from '../../data-dimensions/categorical/categorical-chart-position/categorical-chart-position-builder';
import { CategoricalVisualValueDimensionBuilder } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { PrimaryMarksBuilder } from '../../marks/primary-marks/config/primary-marks-builder';
import { BarsBackgroundsBuilder } from './backgrounds/bars-backgrounds-builder';
import { BarsConfig } from './bars-config';
import { BarsSpec } from './bars-spec';
import { BarsLabelsBuilder } from './labels/bars-labels-builder';
import { resolveSimpleBars } from './resolve-bars';

abstract class BaseDimensionsBuilder<
  Datum,
  TCategoricalValue extends DataValue,
> {
  protected _categoricalDimensionBuilder: CategoricalChartPositionDimensionBuilder<
    Datum,
    TCategoricalValue
  >;
  protected _quantitativeDimensionBuilder: QuantitativeChartPositionDimensionBuilder<Datum>;

  // Getter methods for VicBarsConfigBuilder to access the builders
  get categoricalDimensionBuilder() {
    return this._categoricalDimensionBuilder;
  }

  get quantitativeDimensionBuilder() {
    return this._quantitativeDimensionBuilder;
  }

  protected initCategoricalDimensionBuilder() {
    this._categoricalDimensionBuilder =
      new CategoricalChartPositionDimensionBuilder();
  }

  protected initQuantitativeDimensionBuilder() {
    this._quantitativeDimensionBuilder =
      new QuantitativeChartPositionDimensionBuilder();
  }
}

export class HorizontalBarsDimensionsBuilder<
  Datum,
  TCategoricalValue extends DataValue,
> extends BaseDimensionsBuilder<Datum, TCategoricalValue> {
  /**
   * REQUIRED. Specifies how values derived from `Datum` (of type `number`) set the x domain of the chart, and how those values are displayed.
   *
   * @param x - A function that specifies how the quantitative values that are mapped to the x dimension will be used in the chart.
   */
  x(x: (x: QuantitativeChartPositionDimensionBuilder<Datum>) => void): this {
    this.initQuantitativeDimensionBuilder();
    x(this._quantitativeDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`, though typically `string`) set the y domain of the chart, and how those values are displayed.
   *
   * @param y - A function that specifies how categorical values that are mapped to the y dimension will be used in the chart.
   */
  y(
    y: (
      y: CategoricalChartPositionDimensionBuilder<Datum, TCategoricalValue>
    ) => void
  ): this {
    this.initCategoricalDimensionBuilder();
    y(this._categoricalDimensionBuilder);
    return this;
  }
}

export class VerticalBarsDimensionsBuilder<
  Datum,
  TCategoricalValue extends DataValue,
> extends BaseDimensionsBuilder<Datum, TCategoricalValue> {
  /**
   * REQUIRED. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`, though typically `string`) set the x domain of the chart, and how those values are displayed.
   *
   * @param x - A function that specifies how categorical values that are mapped to the x dimension will be used in the chart.
   */
  x(
    x: (
      x: CategoricalChartPositionDimensionBuilder<Datum, TCategoricalValue>
    ) => void
  ): this {
    this.initCategoricalDimensionBuilder();
    x(this._categoricalDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Specifies how values derived from `Datum` (of type `number`) set the y domain of the chart, and how those values are displayed.
   *
   * @param y - A function that specifies how the quantitative values that are mapped to the y dimension will be used in the chart.
   */
  y(y: (y: QuantitativeChartPositionDimensionBuilder<Datum>) => void): this {
    this.initQuantitativeDimensionBuilder();
    y(this._quantitativeDimensionBuilder);
    return this;
  }
}

/** The parts of a bars spec that every bars builder sets in the same way. */
type SharedBarsSpec<Datum, CategoricalDomain extends DataValue> = Omit<
  BarsSpec<Datum, CategoricalDomain>,
  'marksClass' | 'labels' | 'backgrounds' | 'layout'
>;

/**
 * The builder methods that all bar configs share.
 */
export abstract class BarsBaseConfigBuilder<
  Datum,
  CategoricalDomain extends DataValue,
> extends PrimaryMarksBuilder<Datum> {
  protected _customFills: FillDefinition<Datum>[];
  protected _orientation: 'horizontal' | 'vertical';
  protected colorDimensionBuilder: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  protected categoricalDimensionBuilder: CategoricalChartPositionDimensionBuilder<
    Datum,
    CategoricalDomain
  >;
  protected quantitativeDimensionBuilder: QuantitativeChartPositionDimensionBuilder<Datum>;

  /**
   * OPTIONAL. Specifies how values derived from `Datum` (of type `string`) set the color of the bars, and how those values are displayed.
   *
   * @param color - A function that specifies how values derived from `Datum` will be used to set the color of the bars, or null to unset the color., or null to unset the color function.
   *
   * If not called, all bars will be colored with the first color in `d3.schemeTableau10`, the default `range` color scale.
   */
  color(
    color: (
      color: CategoricalVisualValueDimensionBuilder<Datum, string, string>
    ) => void
  ): this;
  color(color: null): this;
  color(
    color:
      | ((
          color: CategoricalVisualValueDimensionBuilder<Datum, string, string>
        ) => void)
      | null
  ): this {
    if (color === null) {
      this.colorDimensionBuilder = undefined;
      return this;
    }
    this.initColorDimensionBuilder();
    color?.(this.colorDimensionBuilder);
    return this;
  }

  private initColorDimensionBuilder() {
    this.colorDimensionBuilder = new CategoricalVisualValueDimensionBuilder();
  }

  /**
   * OPTIONAL. Determines custom fills for specified bars. Intended to be used with a user-provided fill in <defs> (provided in html) whose `id` is referenced here. The `shouldApply` function is used to determine whether the fill should be applied to a given datum.
   *
   * @param values - An array of custom fills ({ defId: string; shouldApply: (d: Datum) => boolean;}[]), or `null` to unset the custom fills.
   *
   * This will override any fill set by the `color` dimension.
   */
  customFills(values: FillDefinition<Datum>[] | null): this {
    if (values === null) {
      this._customFills = undefined;
      return this;
    }
    this._customFills = values;
    return this;
  }

  /**
   * REQUIRED FOR HORIZONTAL BAR CHART.
   *
   * @param bars - A function that specifies properties for the horizontal bars, or `null` to not set the horizontal orientation.
   */
  horizontal(
    bars: (
      bars: HorizontalBarsDimensionsBuilder<Datum, CategoricalDomain>
    ) => void
  ): this;
  horizontal(bars: null): this;
  horizontal(
    bars:
      | ((
          bars: HorizontalBarsDimensionsBuilder<Datum, CategoricalDomain>
        ) => void)
      | null
  ): this {
    // Do not reset anything if null is passed, as vertical will set properties if no horizontal is provided.
    // allow for
    // .horizontal(bars => condition ? bars.stuff() : null)
    // .vertical(bars => !condition ? bars.stuff() : null)
    if (bars === null) return this;
    this._orientation = 'horizontal';
    const builder = new HorizontalBarsDimensionsBuilder<
      Datum,
      CategoricalDomain
    >();
    bars(builder);
    this.categoricalDimensionBuilder = builder.categoricalDimensionBuilder;
    this.quantitativeDimensionBuilder = builder.quantitativeDimensionBuilder;
    return this;
  }

  /**
   * REQUIRED FOR VERTICAL BAR CHART.
   *
   * @param bars - A function that specifies properties for the vertical bars, or `null` to not set the vertical orientation.
   */
  vertical(
    bars: (
      bars: VerticalBarsDimensionsBuilder<Datum, CategoricalDomain>
    ) => void
  ): this;
  vertical(bars: null): this;
  vertical(
    bars:
      | ((
          bars: VerticalBarsDimensionsBuilder<Datum, CategoricalDomain>
        ) => void)
      | null
  ): this {
    if (bars === null) return this;
    this._orientation = 'vertical';
    const builder = new VerticalBarsDimensionsBuilder<
      Datum,
      CategoricalDomain
    >();
    bars(builder);
    this.categoricalDimensionBuilder = builder.categoricalDimensionBuilder;
    this.quantitativeDimensionBuilder = builder.quantitativeDimensionBuilder;
    return this;
  }

  protected override validateBuilder(componentName: string): void {
    super.validateBuilder(componentName);
    if (!this.colorDimensionBuilder) {
      this.initColorDimensionBuilder();
    }
    if (!this._orientation) {
      // Technically we could make horizontal the default, but we want to make sure users are thinking about this.
      throw new Error(
        `${componentName} Builder: Orientation is required. Please use method 'horizontal' or 'vertical' to set orientation.`
      );
    }
    if (!this.categoricalDimensionBuilder) {
      // Note that the chart will still build if there is not categorical dimension provided but it will not be full featured/anything we imagine users wanting, so we make this required.
      const dimension = this.getCategoricalDimensionName();
      throw new Error(
        `${componentName} Builder: ${dimension} dimension is required. Please use ${dimension.toLowerCase()} method to create dimension.`
      );
    }
    if (!this.quantitativeDimensionBuilder) {
      const dimension = this.getQuantitativeDimensionName();
      throw new Error(
        `${componentName} Builder: ${dimension} dimension is required. Please use ${dimension.toLowerCase()} method to create dimension.`
      );
    }
  }

  /** Must be called after `validateBuilder`. */
  protected buildSharedSpec(): SharedBarsSpec<Datum, CategoricalDomain> {
    return {
      color: this.colorDimensionBuilder._build('Color', {
        range: schemeTableau10,
        valueAccessor: () => '',
      }),
      customFills: this._customFills,
      data: this._data,
      datumClass: this._datumClass,
      mixBlendMode: this._mixBlendMode,
      categorical: this.categoricalDimensionBuilder._build(
        'band',
        this.getCategoricalDimensionName()
      ),
      orientation: this._orientation,
      quantitative: this.quantitativeDimensionBuilder._build(
        this.getQuantitativeDimensionName()
      ),
    };
  }

  protected getCategoricalDimensionName(): string {
    return this._orientation === 'horizontal' ? 'Y' : 'X';
  }

  protected getQuantitativeDimensionName(): string {
    return this._orientation === 'horizontal' ? 'X' : 'Y';
  }
}

/**
 * Builds a configuration object for a BarsComponent.
 *
 * Must be added to a providers array in or above the component that consumes it if it is injected via the constructor. (e.g. `providers: [VicBarsConfigBuilder]` in the component decorator)
 *
 * The first generic parameter, Datum, is the type of the data that will be used to create the bars.
 *
 * The second generic parameter, TCategoricalValue, is the type of the categorical data that will be used to position the bars.
 */
@Injectable()
export class VicBarsConfigBuilder<
  Datum,
  CategoricalDomain extends DataValue,
> extends BarsBaseConfigBuilder<Datum, CategoricalDomain> {
  protected backgroundsBuilder: BarsBackgroundsBuilder;
  protected labelsBuilder: BarsLabelsBuilder<Datum>;

  /**
   * OPTIONAL. Specifies properties of bars to be drawn behind the bars that represent data values. The background bars span the full width of the chart.
   *
   * @param backgrounds - A function that specifies the color of background bars and whether they respond to events, or `null` to unset the backgrounds function.
   *
   * If called with no arguments, the default background will be `whitesmoke` and events will be `false`.
   *
   * If not called, no background bars will be created.
   */
  backgrounds(backgrounds: (backgrounds: BarsBackgroundsBuilder) => void): this;
  backgrounds(): this;
  backgrounds(backgrounds: null): this;
  backgrounds(
    backgrounds: ((backgrounds: BarsBackgroundsBuilder) => void) | null | void
  ): this {
    if (backgrounds === null) {
      this.backgroundsBuilder = undefined;
      return this;
    }
    this.backgroundsBuilder = new BarsBackgroundsBuilder();
    if (backgrounds) {
      backgrounds?.(this.backgroundsBuilder);
    }
    return this;
  }

  /**
   * OPTIONAL. Specifies properties of labels to be rendered at the end of bars, typically used to show bar values.
   *
   * @param labels - A function that specifies properties for the labels, or `null` to unset the labels.
   *
   * If not called, no labels will be created.
   */
  labels(labels: (labels: BarsLabelsBuilder<Datum>) => void): this;
  labels(labels: null): this;
  labels(labels: ((labels: BarsLabelsBuilder<Datum>) => void) | null): this {
    if (labels === null) {
      this.labelsBuilder = undefined;
      return this;
    }
    this.labelsBuilder = new BarsLabelsBuilder<Datum>();
    labels?.(this.labelsBuilder);
    return this;
  }

  /**
   * REQUIRED. Validates and builds the configuration object for the bars that can be passed to BarsComponent.
   *
   * The user must call this at the end of the chain of methods to build the configuration object.
   */
  getConfig(): BarsConfig<Datum, CategoricalDomain> {
    this.validateBuilder('Bars');
    return resolveSimpleBars({
      ...this.buildSharedSpec(),
      marksClass: 'vic-bars',
      backgrounds: this.backgroundsBuilder?._build(),
      labels: this.labelsBuilder?._build(),
      layout: { kind: 'simple' },
    });
  }
}
