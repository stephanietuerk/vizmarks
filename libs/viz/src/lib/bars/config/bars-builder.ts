import { Injectable } from '@angular/core';
import { schemeTableau10 } from 'd3';
import { DataValue } from '../../core/types/values';
import { FillDefinition } from '../../data-dimensions';
import { QuantitativeChartPositionDimensionBuilder } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-builder';
import { OrdinalChartMultipleDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-builder';
import { OrdinalChartPositionDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-builder';
import { CategoricalVisualValueDimensionBuilder } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { PrimaryMarksBuilder } from '../../marks/primary-marks/config/primary-marks-builder';
import { BarsBackgroundsBuilder } from './backgrounds/bars-backgrounds-builder';
import { BarsConfig } from './bars-config';
import { BarsSpec } from './bars-spec';
import { BarsLabelsBuilder } from './labels/bars-labels-builder';
import { resolveSimpleBars } from './resolve-bars';

abstract class BaseDimensionsBuilder<Datum, TOrdinalValue extends DataValue> {
  protected _ordinalDimensionBuilder:
    OrdinalChartPositionDimensionBuilder<Datum, TOrdinalValue> | undefined;
  protected _quantitativeDimensionBuilder:
    QuantitativeChartPositionDimensionBuilder<Datum> | undefined;

  // Getter methods for VicBarsConfigBuilder to access the builders
  get ordinalDimensionBuilder() {
    return this._ordinalDimensionBuilder;
  }

  get quantitativeDimensionBuilder() {
    return this._quantitativeDimensionBuilder;
  }
}

export class HorizontalBarsDimensionsBuilder<
  Datum,
  TOrdinalValue extends DataValue,
> extends BaseDimensionsBuilder<Datum, TOrdinalValue> {
  /**
   * REQUIRED. Specifies how values derived from `Datum` (of type `number`) set the x domain of the chart, and how those values are displayed.
   *
   * @param x - A function that specifies how the quantitative values that are mapped to the x dimension will be used in the chart.
   */
  x(x: (x: QuantitativeChartPositionDimensionBuilder<Datum>) => void): this {
    this._quantitativeDimensionBuilder =
      new QuantitativeChartPositionDimensionBuilder();
    x(this._quantitativeDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`, though typically `string`) set the y domain of the chart, and how those values are displayed.
   *
   * @param y - A function that specifies how ordinal values that are mapped to the y dimension will be used in the chart.
   */
  y(
    y: (y: OrdinalChartPositionDimensionBuilder<Datum, TOrdinalValue>) => void
  ): this {
    this._ordinalDimensionBuilder = new OrdinalChartPositionDimensionBuilder();
    y(this._ordinalDimensionBuilder);
    return this;
  }
}

export class VerticalBarsDimensionsBuilder<
  Datum,
  TOrdinalValue extends DataValue,
> extends BaseDimensionsBuilder<Datum, TOrdinalValue> {
  /**
   * REQUIRED. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`, though typically `string`) set the x domain of the chart, and how those values are displayed.
   *
   * @param x - A function that specifies how ordinal values that are mapped to the x dimension will be used in the chart.
   */
  x(
    x: (x: OrdinalChartPositionDimensionBuilder<Datum, TOrdinalValue>) => void
  ): this {
    this._ordinalDimensionBuilder = new OrdinalChartPositionDimensionBuilder();
    x(this._ordinalDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Specifies how values derived from `Datum` (of type `number`) set the y domain of the chart, and how those values are displayed.
   *
   * @param y - A function that specifies how the quantitative values that are mapped to the y dimension will be used in the chart.
   */
  y(y: (y: QuantitativeChartPositionDimensionBuilder<Datum>) => void): this {
    this._quantitativeDimensionBuilder =
      new QuantitativeChartPositionDimensionBuilder();
    y(this._quantitativeDimensionBuilder);
    return this;
  }
}

/** The parts of a bars spec that every bars builder sets in the same way. */
type SharedBarsSpec<Datum, OrdinalDomain extends DataValue> = Omit<
  BarsSpec<Datum, OrdinalDomain>,
  'marksClass' | 'labels' | 'backgrounds' | 'layout' | 'multiples'
>;

/**
 * The builder methods that all bar configs share.
 */
export abstract class BarsBaseConfigBuilder<
  Datum,
  OrdinalDomain extends DataValue,
> extends PrimaryMarksBuilder<Datum> {
  protected _customFills: FillDefinition<Datum>[] | undefined;
  protected _orientation: 'horizontal' | 'vertical' | undefined;
  protected colorDimensionBuilder:
    CategoricalVisualValueDimensionBuilder<Datum, string, string> | undefined;
  protected ordinalDimensionBuilder:
    OrdinalChartPositionDimensionBuilder<Datum, OrdinalDomain> | undefined;
  protected quantitativeDimensionBuilder:
    QuantitativeChartPositionDimensionBuilder<Datum> | undefined;

  /**
   * OPTIONAL. Specifies how values derived from `Datum` (of type `string`) set the color of the bars, and how those values are displayed.
   *
   * @param color - A function that specifies how values derived from `Datum` will be used to set the color of the bars, or null to unset the color., or null to unset the color function.
   *
   * If not called, all bars will be colored with the first color in `d3.schemeTableau10`, the default `range` color scale.
   */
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
    this.colorDimensionBuilder = new CategoricalVisualValueDimensionBuilder();
    color(this.colorDimensionBuilder);
    return this;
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
    bars:
      | ((bars: HorizontalBarsDimensionsBuilder<Datum, OrdinalDomain>) => void)
      | null
  ): this {
    // Do not reset anything if null is passed, as vertical will set properties if no horizontal is provided.
    // allow for
    // .horizontal(bars => condition ? bars.stuff() : null)
    // .vertical(bars => !condition ? bars.stuff() : null)
    if (bars === null) return this;
    this._orientation = 'horizontal';
    const builder = new HorizontalBarsDimensionsBuilder<Datum, OrdinalDomain>();
    bars(builder);
    this.ordinalDimensionBuilder = builder.ordinalDimensionBuilder;
    this.quantitativeDimensionBuilder = builder.quantitativeDimensionBuilder;
    return this;
  }

  /**
   * REQUIRED FOR VERTICAL BAR CHART.
   *
   * @param bars - A function that specifies properties for the vertical bars, or `null` to not set the vertical orientation.
   */
  vertical(
    bars:
      | ((bars: VerticalBarsDimensionsBuilder<Datum, OrdinalDomain>) => void)
      | null
  ): this {
    if (bars === null) return this;
    this._orientation = 'vertical';
    const builder = new VerticalBarsDimensionsBuilder<Datum, OrdinalDomain>();
    bars(builder);
    this.ordinalDimensionBuilder = builder.ordinalDimensionBuilder;
    this.quantitativeDimensionBuilder = builder.quantitativeDimensionBuilder;
    return this;
  }

  /**
   * Builds the parts of the spec that every bars builder has. Throws an error that names the component if the user has not set a required part.
   */
  protected buildSharedSpec(
    componentName: string
  ): SharedBarsSpec<Datum, OrdinalDomain> {
    const data = this.getRequiredData(componentName);
    if (!this._orientation) {
      // Technically we could make horizontal the default, but we want to make sure users are thinking about this.
      throw new Error(
        `${componentName} Builder: Orientation is required. Please use method 'horizontal' or 'vertical' to set orientation.`
      );
    }
    const isHorizontal = this._orientation === 'horizontal';
    const ordinalName = isHorizontal ? 'Y' : 'X';
    const quantitativeName = isHorizontal ? 'X' : 'Y';
    if (!this.ordinalDimensionBuilder) {
      // Note that the chart will still build if there is not ordinal dimension provided but it will not be full featured/anything we imagine users wanting, so we make this required.
      throw this.getMissingDimensionError(componentName, ordinalName);
    }
    if (!this.quantitativeDimensionBuilder) {
      throw this.getMissingDimensionError(componentName, quantitativeName);
    }
    const colorDimensionBuilder =
      this.colorDimensionBuilder ??
      new CategoricalVisualValueDimensionBuilder<Datum, string, string>();
    return {
      color: colorDimensionBuilder._build('Color', {
        range: schemeTableau10,
        valueAccessor: () => '',
      }),
      customFills: this._customFills,
      data,
      datumClass: this._datumClass,
      mixBlendMode: this._mixBlendMode,
      ordinal: this.ordinalDimensionBuilder._build('band', ordinalName),
      orientation: this._orientation,
      quantitative: this.quantitativeDimensionBuilder._build(quantitativeName),
    };
  }

  private getMissingDimensionError(
    componentName: string,
    dimension: 'X' | 'Y'
  ): Error {
    return new Error(
      `${componentName} Builder: ${dimension} dimension is required. Please use ${dimension.toLowerCase()} method to create dimension.`
    );
  }
}

/**
 * The builder methods that simple and grouped bar configs share: backgrounds and labels.
 */
export abstract class BarsWithLabelsConfigBuilder<
  Datum,
  OrdinalDomain extends DataValue,
> extends BarsBaseConfigBuilder<Datum, OrdinalDomain> {
  protected backgroundsBuilder: BarsBackgroundsBuilder | undefined;
  protected labelsBuilder: BarsLabelsBuilder<Datum> | undefined;

  /**
   * OPTIONAL. Specifies properties of bars to be drawn behind the bars that represent data values. The background bars span the full width of the chart.
   *
   * @param backgrounds - A function that specifies the color of background bars and whether they are interactive, or `null` to unset the backgrounds function.
   *
   * If called with no arguments, the default background will be `whitesmoke` and the backgrounds will not be interactive.
   *
   * If not called, no background bars will be created.
   */
  backgrounds(
    backgrounds?: ((backgrounds: BarsBackgroundsBuilder) => void) | null
  ): this {
    if (backgrounds === null) {
      this.backgroundsBuilder = undefined;
      return this;
    }
    this.backgroundsBuilder = new BarsBackgroundsBuilder();
    backgrounds?.(this.backgroundsBuilder);
    return this;
  }

  /**
   * OPTIONAL. Specifies properties of labels to be rendered at the end of bars, typically used to show bar values.
   *
   * @param labels - A function that specifies properties for the labels, or `null` to unset the labels.
   *
   * If not called, no labels will be created.
   */
  labels(labels: ((labels: BarsLabelsBuilder<Datum>) => void) | null): this {
    if (labels === null) {
      this.labelsBuilder = undefined;
      return this;
    }
    this.labelsBuilder = new BarsLabelsBuilder<Datum>();
    labels(this.labelsBuilder);
    return this;
  }
}

/**
 * Builds a configuration object for a BarsComponent.
 *
 * Must be added to a providers array in or above the component that consumes it if it is injected via the constructor. (e.g. `providers: [VicBarsConfigBuilder]` in the component decorator)
 *
 * The first generic parameter, Datum, is the type of the data that will be used to create the bars.
 *
 * The second generic parameter, TOrdinalValue, is the type of the ordinal data that will be used to position the bars.
 */
@Injectable()
export class VicBarsConfigBuilder<
  Datum,
  OrdinalDomain extends DataValue,
> extends BarsWithLabelsConfigBuilder<Datum, OrdinalDomain> {
  protected multiplesDimensionBuilder:
    OrdinalChartMultipleDimensionBuilder<Datum, DataValue> | undefined;

  /**
   * OPTIONAL. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`) assign each datum to one chart of a set of charts, for small multiples.
   *
   * Bind the config in every chart of the set, and give each chart the value whose datums it draws with `[multiple]` on the chart, for example `@for (value of config.multiples.domain; track value) { <vic-xy-chart [multiple]="value"> ... }`. Every chart has the same ordinal and quantitative domains, which come from the datums of all of the charts. Each chart has one bar for each ordinal value: the first datum with that value among the chart's datums.
   *
   * @param multiples - A function that specifies how values derived from `Datum` assign datums to charts, or `null` to unset the multiples dimension.
   *
   * If not called, the bars draw all of the data in every chart.
   */
  multiples(
    multiples:
      | ((
          multiples: OrdinalChartMultipleDimensionBuilder<Datum, DataValue>
        ) => void)
      | null
  ): this {
    if (multiples === null) {
      this.multiplesDimensionBuilder = undefined;
      return this;
    }
    this.multiplesDimensionBuilder = new OrdinalChartMultipleDimensionBuilder();
    multiples(this.multiplesDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Validates and builds the configuration object for the bars that can be passed to BarsComponent.
   *
   * The user must call this at the end of the chain of methods to build the configuration object.
   */
  build(): BarsConfig<Datum, OrdinalDomain> {
    return resolveSimpleBars({
      ...this.buildSharedSpec('Bars'),
      marksClass: 'vic-bars',
      backgrounds: this.backgroundsBuilder?._build(),
      labels: this.labelsBuilder?._build(),
      layout: { kind: 'simple' },
      multiples: this.multiplesDimensionBuilder?._build('Multiples'),
    });
  }
}
