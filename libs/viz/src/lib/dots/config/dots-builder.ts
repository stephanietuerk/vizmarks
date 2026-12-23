import { Injectable } from '@angular/core';
import { schemeTableau10 } from 'd3';
import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { DateChartPositionDimensionBuilder } from '../../data-dimensions/continuous/date-chart-position/date-chart-position-builder';
import { QuantitativeChartPositionDimensionBuilder } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-builder';
import { QuantitativeVisualValueDimensionBuilder } from '../../data-dimensions/continuous/quantitative-visual-value/quantitative-visual-value-builder';
import { CategoricalChartPositionDimensionBuilder } from '../../data-dimensions/categorical/categorical-chart-position/categorical-chart-position-builder';
import { CategoricalVisualValueDimensionBuilder } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { PrimaryMarksBuilder } from '../../marks/primary-marks/config/primary-marks-builder';
import { StrokeBuilder } from '../../stroke/stroke-builder';
import { DotsConfig } from './dots-config';
import { resolveDots } from './resolve-dots';

const DEFAULT = {
  _pointerDetectionRadius: 12,
  _opacity: 1,
};

@Injectable()
export class VicDotsConfigBuilder<
  Datum,
  XCategoricalDomain extends DataValue = string,
  YCategoricalDomain extends DataValue = string,
> extends PrimaryMarksBuilder<Datum> {
  private _opacity: number;
  private _pointerDetectionRadius: number;
  private fillBuilderCategorical: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  private fillBuilderQuantitative: QuantitativeVisualValueDimensionBuilder<
    Datum,
    string
  >;
  private fillBuilderConst: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  private radiusBuilderCategorical: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    number
  >;
  private radiusBuilderQuantitative: QuantitativeVisualValueDimensionBuilder<
    Datum,
    number
  >;
  private radiusBuilderConst: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    number
  >;
  private strokeBuilder: StrokeBuilder;
  private xBuilderQuantitative: QuantitativeChartPositionDimensionBuilder<Datum>;
  private xBuilderDate: DateChartPositionDimensionBuilder<Datum>;
  private xBuilderCategorical: CategoricalChartPositionDimensionBuilder<
    Datum,
    XCategoricalDomain
  >;
  private yBuilderQuantitative: QuantitativeChartPositionDimensionBuilder<Datum>;
  private yBuilderDate: DateChartPositionDimensionBuilder<Datum>;
  private yBuilderCategorical: CategoricalChartPositionDimensionBuilder<
    Datum,
    YCategoricalDomain
  >;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Sets the appearance of the fill for the dots using a color string.
   *
   * If a string is passed, it will be used as the color for all dots.
   *
   * @default 'schemeTableau10[0]'
   */
  fill(fill: null): this;
  fill(fill: string): this;
  fill(fill: string | null): this {
    if (fill === null) {
      this.fillBuilderConst = undefined;
      return this;
    }
    this.fillBuilderConst = new CategoricalVisualValueDimensionBuilder();
    this.fillBuilderConst.valueAccessor(() => '').range([fill]);
    return this;
  }

  /**
   * OPTIONAL. Sets the appearance of the fill for the dots using a categorical dimension.
   *
   */
  fillCategorical(fill: null): this;
  fillCategorical(
    fill: (
      fill: CategoricalVisualValueDimensionBuilder<Datum, string, string>
    ) => void
  ): this;
  fillCategorical(
    fill:
      | ((
          fill: CategoricalVisualValueDimensionBuilder<Datum, string, string>
        ) => void)
      | null
  ): this {
    if (fill === null) {
      this.fillBuilderCategorical = undefined;
      return this;
    }
    this.fillBuilderCategorical = new CategoricalVisualValueDimensionBuilder();
    fill(this.fillBuilderCategorical);
    return this;
  }

  /**
   * OPTIONAL. Specifies the fill of the dots using a quantitative dimension.
   *
   * A dot whose datum has no value for the dimension is gray, unless the dimension's scale has a color for a missing value. To set that color, use a D3 scale with `unknown`, for example, `scaleFn(() => scaleLinear<string>().unknown('pink'))`.
   *
   * @param fill - A callback that specifies how quantitative values are transformed into colors, or `null` to unset the quantitative fill.
   */
  fillQuantitative(fill: null): this;
  fillQuantitative(
    fill: (fill: QuantitativeVisualValueDimensionBuilder<Datum, string>) => void
  ): this;
  fillQuantitative(
    fill:
      | ((fill: QuantitativeVisualValueDimensionBuilder<Datum, string>) => void)
      | null
  ): this {
    if (fill === null) {
      this.fillBuilderQuantitative = undefined;
      return this;
    }
    this.initFillBuilderQuantitative();
    fill(this.fillBuilderQuantitative);
    return this;
  }

  private initFillBuilderQuantitative(): void {
    this.fillBuilderQuantitative =
      new QuantitativeVisualValueDimensionBuilder();
  }

  /**
   * OPTIONAL. Sets the opacity of the dots.
   *
   * @default 1
   */
  opacity(opacity: number): this {
    this._opacity = opacity;
    return this;
  }

  /**
   * OPTIONAL. The size of the radius of the dots
   *
   * This is temporarily a constant.
   *
   * @default 2
   */
  radius(radius: null): this;
  radius(radius: number): this;
  radius(radius: number | null): this {
    if (radius === null) {
      this.radiusBuilderConst = undefined;
      return this;
    }
    this.radiusBuilderConst = new CategoricalVisualValueDimensionBuilder();
    this.radiusBuilderConst.range([radius]);
    return this;
  }

  /**
   * OPTIONAL. Sets the radius of the dots using a categorical dimension.
   *
   * The dimension must be given either a `range` or a `scale`.
   */
  radiusCategorical(radius: null): this;
  radiusCategorical(
    radius: (
      radius: CategoricalVisualValueDimensionBuilder<Datum, string, number>
    ) => void
  ): this;
  radiusCategorical(
    radius:
      | ((
          radius: CategoricalVisualValueDimensionBuilder<Datum, string, number>
        ) => void)
      | null
  ): this {
    if (radius === null) {
      this.radiusBuilderCategorical = undefined;
      return this;
    }
    this.radiusBuilderCategorical =
      new CategoricalVisualValueDimensionBuilder();
    radius(this.radiusBuilderCategorical);
    return this;
  }

  /**
   * OPTIONAL. Specifies the radius of the dots using a quantitative dimension.
   *
   * A dot whose datum has no value for the dimension has a radius of 0, unless the dimension's scale has a radius for a missing value.
   *
   * @param radius - A callback that specifies how quantitative values are transformed into radii, or `null` to unset the quantitative radius.
   */
  radiusQuantitative(radius: null): this;
  radiusQuantitative(
    radius: (
      radius: QuantitativeVisualValueDimensionBuilder<Datum, number>
    ) => void
  ): this;
  radiusQuantitative(
    radius:
      | ((
          radius: QuantitativeVisualValueDimensionBuilder<Datum, number>
        ) => void)
      | null
  ): this {
    if (radius === null) {
      this.radiusBuilderQuantitative = undefined;
      return this;
    }
    this.radiusBuilderQuantitative =
      new QuantitativeVisualValueDimensionBuilder();
    radius(this.radiusBuilderQuantitative);
    return this;
  }

  /**
   * OPTIONAL. Sets the appearance of the stroke for the dots.
   */
  stroke(stroke: null): this;
  stroke(stroke: (stroke: StrokeBuilder) => void): this;
  stroke(stroke: ((stroke: StrokeBuilder) => void) | null): this {
    if (stroke === null) {
      this.strokeBuilder = undefined;
      return this;
    }
    this.initStrokeBuilder();
    stroke(this.strokeBuilder);
    return this;
  }

  private initStrokeBuilder(): void {
    this.strokeBuilder = new StrokeBuilder();
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  xDate(x: null): this;
  xDate(x: (x: DateChartPositionDimensionBuilder<Datum>) => void): this;
  xDate(
    x: ((x: DateChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (x === null) {
      this.xBuilderDate = undefined;
      return this;
    }
    this.xBuilderDate = new DateChartPositionDimensionBuilder<Datum>();
    x(this.xBuilderDate);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  xQuantitative(x: null): this;
  xQuantitative(
    x: (x: QuantitativeChartPositionDimensionBuilder<Datum>) => void
  ): this;
  xQuantitative(
    x: ((x: QuantitativeChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (x === null) {
      this.xBuilderQuantitative = undefined;
      return this;
    }
    this.xBuilderQuantitative =
      new QuantitativeChartPositionDimensionBuilder<Datum>();
    x(this.xBuilderQuantitative);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  xCategorical(x: null): this;
  xCategorical(
    x: (
      x: CategoricalChartPositionDimensionBuilder<Datum, XCategoricalDomain>
    ) => void
  ): this;
  xCategorical(
    x:
      | ((
          x: CategoricalChartPositionDimensionBuilder<Datum, XCategoricalDomain>
        ) => void)
      | null
  ): this {
    if (x === null) {
      this.xBuilderCategorical = undefined;
      return this;
    }
    this.xBuilderCategorical = new CategoricalChartPositionDimensionBuilder<
      Datum,
      XCategoricalDomain
    >();
    x(this.xBuilderCategorical);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  yDate(y: null): this;
  yDate(y: (y: DateChartPositionDimensionBuilder<Datum>) => void): this;
  yDate(
    y: ((y: DateChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (y === null) {
      this.yBuilderDate = undefined;
      return this;
    }
    this.yBuilderDate = new DateChartPositionDimensionBuilder<Datum>();
    y(this.yBuilderDate);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  yQuantitative(y: null): this;
  yQuantitative(
    y: (y: QuantitativeChartPositionDimensionBuilder<Datum>) => void
  ): this;
  yQuantitative(
    y: ((y: QuantitativeChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (y === null) {
      this.yBuilderQuantitative = undefined;
      return this;
    }
    this.yBuilderQuantitative =
      new QuantitativeChartPositionDimensionBuilder<Datum>();
    y(this.yBuilderQuantitative);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  yCategorical(y: null): this;
  yCategorical(
    y: (
      y: CategoricalChartPositionDimensionBuilder<Datum, YCategoricalDomain>
    ) => void
  ): this;
  yCategorical(
    y:
      | ((
          y: CategoricalChartPositionDimensionBuilder<Datum, YCategoricalDomain>
        ) => void)
      | null
  ): this {
    if (y === null) {
      this.yBuilderCategorical = undefined;
      return this;
    }
    this.yBuilderCategorical = new CategoricalChartPositionDimensionBuilder<
      Datum,
      YCategoricalDomain
    >();
    y(this.yBuilderCategorical);
    return this;
  }

  /**
   * REQUIRED. Validates and builds the configuration object for the bars that can be passed to BarsComponent.
   *
   * The user must call this at the end of the chain of methods to build the configuration object.
   */
  getConfig(): DotsConfig<Datum, XCategoricalDomain, YCategoricalDomain> {
    this.validateBuilder();
    const fillName = 'Dots Fill';
    const radiusName = 'Dots Radius';
    const xName = 'Dots X';
    const yName = 'Dots Y';
    const categoricalFillBuilder =
      this.fillBuilderCategorical ?? this.fillBuilderConst;
    const categoricalRadiusBuilder =
      this.radiusBuilderCategorical ?? this.radiusBuilderConst;
    return resolveDots({
      marksClass: 'vic-dots',
      data: this._data,
      datumClass: this._datumClass,
      fill: categoricalFillBuilder
        ? categoricalFillBuilder._build(fillName, {
            range: schemeTableau10,
            valueAccessor: () => '',
          })
        : this.fillBuilderQuantitative._build(fillName),
      mixBlendMode: this._mixBlendMode,
      opacity: this._opacity,
      pointerDetectionRadius: this._pointerDetectionRadius,
      radius: categoricalRadiusBuilder
        ? categoricalRadiusBuilder._build(radiusName, {
            valueAccessor: () => '',
          })
        : this.radiusBuilderQuantitative._build(radiusName),
      stroke: this.strokeBuilder?._build(),
      x: this.xBuilderDate
        ? this.xBuilderDate._build(xName)
        : this.xBuilderQuantitative
          ? this.xBuilderQuantitative._build(xName)
          : this.xBuilderCategorical._build('point', xName),
      y: this.yBuilderDate
        ? this.yBuilderDate._build(yName)
        : this.yBuilderQuantitative
          ? this.yBuilderQuantitative._build(yName)
          : this.yBuilderCategorical._build('point', yName),
    });
  }

  protected override validateBuilder(): void {
    super.validateBuilder('Dots');
    const fillBuilders = [
      this.fillBuilderCategorical,
      this.fillBuilderQuantitative,
      this.fillBuilderConst,
    ];
    const numFillBuilders = fillBuilders.filter(
      (builder) => builder !== undefined
    ).length;
    if (numFillBuilders === 0) {
      this.fillBuilderCategorical =
        new CategoricalVisualValueDimensionBuilder();
      this.fillBuilderCategorical.range([schemeTableau10[0]]);
    }
    if (numFillBuilders > 1) {
      throw new Error(
        `Dots Builder: Only one fill method can be called with a truthy value. Currently ${numFillBuilders} are called.`
      );
    }
    const radiusBuilders = [
      this.radiusBuilderCategorical,
      this.radiusBuilderQuantitative,
      this.radiusBuilderConst,
    ];
    const numRadiusBuilders = radiusBuilders.filter(
      (builder) => builder !== undefined
    ).length;
    if (numRadiusBuilders === 0) {
      this.radiusBuilderCategorical =
        new CategoricalVisualValueDimensionBuilder();
      this.radiusBuilderCategorical.range([2]);
    }
    if (numRadiusBuilders > 1) {
      throw new Error(
        `Dots Builder: Only one radius method can be called with a truthy value. Currently ${numRadiusBuilders} are called.`
      );
    }
    if (
      +!!this.xBuilderQuantitative +
        +!!this.xBuilderDate +
        +!!this.xBuilderCategorical !==
      1
    ) {
      throw new Error(
        'Dots Builder: Exactly one X dimension is required. Please use one of `xDate`, `xQuantitative`, or `xCategorical` to set it.'
      );
    }
    if (
      +!!this.yBuilderQuantitative +
        +!!this.yBuilderDate +
        +!!this.yBuilderCategorical !==
      1
    ) {
      throw new Error(
        'Dots Builder: Exactly one Y dimension is required. Please use one of `yDate`, `yQuantitative`, or `yCategorical` to set it.'
      );
    }
  }
}
