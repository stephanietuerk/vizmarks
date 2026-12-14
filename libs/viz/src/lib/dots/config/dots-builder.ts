import { Injectable } from '@angular/core';
import { schemeTableau10 } from 'd3';
import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { DateChartPositionDimensionBuilder } from '../../data-dimensions/continuous-quantitative/date-chart-position/date-chart-position-builder';
import { NumberChartPositionDimensionBuilder } from '../../data-dimensions/continuous-quantitative/number-chart-position/number-chart-position-builder';
import { NumberVisualValueDimensionBuilder } from '../../data-dimensions/continuous-quantitative/number-visual-value/number-visual-value-builder';
import { OrdinalChartPositionDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-builder';
import { OrdinalVisualValueDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value-builder';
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
  XOrdinalDomain extends DataValue = string,
  YOrdinalDomain extends DataValue = string,
> extends PrimaryMarksBuilder<Datum> {
  private _opacity: number;
  private _pointerDetectionRadius: number;
  private fillBuilderCategorical: OrdinalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  private fillBuilderNumber: NumberVisualValueDimensionBuilder<Datum, string>;
  private fillBuilderConst: OrdinalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  private radiusBuilderCategorical: OrdinalVisualValueDimensionBuilder<
    Datum,
    string,
    number
  >;
  private radiusBuilderNumber: NumberVisualValueDimensionBuilder<Datum, number>;
  private radiusBuilderConst: OrdinalVisualValueDimensionBuilder<
    Datum,
    string,
    number
  >;
  private strokeBuilder: StrokeBuilder;
  private xBuilderNumeric: NumberChartPositionDimensionBuilder<Datum>;
  private xBuilderDate: DateChartPositionDimensionBuilder<Datum>;
  private xBuilderOrdinal: OrdinalChartPositionDimensionBuilder<
    Datum,
    XOrdinalDomain
  >;
  private yBuilderNumeric: NumberChartPositionDimensionBuilder<Datum>;
  private yBuilderDate: DateChartPositionDimensionBuilder<Datum>;
  private yBuilderOrdinal: OrdinalChartPositionDimensionBuilder<
    Datum,
    YOrdinalDomain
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
    this.fillBuilderConst = new OrdinalVisualValueDimensionBuilder();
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
      fill: OrdinalVisualValueDimensionBuilder<Datum, string, string>
    ) => void
  ): this;
  fillCategorical(
    fill:
      | ((
          fill: OrdinalVisualValueDimensionBuilder<Datum, string, string>
        ) => void)
      | null
  ): this {
    if (fill === null) {
      this.fillBuilderCategorical = undefined;
      return this;
    }
    this.fillBuilderCategorical = new OrdinalVisualValueDimensionBuilder();
    fill(this.fillBuilderCategorical);
    return this;
  }

  /**
   * OPTIONAL. Specifies the fill of the dots using a numeric dimension.
   *
   * A dot whose datum has no value for the dimension is gray, unless the dimension's scale has a color for a missing value. To set that color, use a D3 scale with `unknown`, for example, `scaleFn(() => scaleLinear<string>().unknown('pink'))`.
   *
   * @param fill - A callback that specifies how number values are transformed into colors, or `null` to unset the numeric fill.
   */
  fillNumeric(fill: null): this;
  fillNumeric(
    fill: (fill: NumberVisualValueDimensionBuilder<Datum, string>) => void
  ): this;
  fillNumeric(
    fill:
      ((fill: NumberVisualValueDimensionBuilder<Datum, string>) => void) | null
  ): this {
    if (fill === null) {
      this.fillBuilderNumber = undefined;
      return this;
    }
    this.initFillBuilderNumber();
    fill(this.fillBuilderNumber);
    return this;
  }

  private initFillBuilderNumber(): void {
    this.fillBuilderNumber = new NumberVisualValueDimensionBuilder();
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
    this.radiusBuilderConst = new OrdinalVisualValueDimensionBuilder();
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
      radius: OrdinalVisualValueDimensionBuilder<Datum, string, number>
    ) => void
  ): this;
  radiusCategorical(
    radius:
      | ((
          radius: OrdinalVisualValueDimensionBuilder<Datum, string, number>
        ) => void)
      | null
  ): this {
    if (radius === null) {
      this.radiusBuilderCategorical = undefined;
      return this;
    }
    this.radiusBuilderCategorical = new OrdinalVisualValueDimensionBuilder(
      null
    );
    radius(this.radiusBuilderCategorical);
    return this;
  }

  /**
   * OPTIONAL. Specifies the radius of the dots using a numeric dimension.
   *
   * A dot whose datum has no value for the dimension has a radius of 0, unless the dimension's scale has a radius for a missing value.
   *
   * @param radius - A callback that specifies how number values are transformed into radii, or `null` to unset the numeric radius.
   */
  radiusNumeric(radius: null): this;
  radiusNumeric(
    radius: (radius: NumberVisualValueDimensionBuilder<Datum, number>) => void
  ): this;
  radiusNumeric(
    radius:
      | ((radius: NumberVisualValueDimensionBuilder<Datum, number>) => void)
      | null
  ): this {
    if (radius === null) {
      this.radiusBuilderNumber = undefined;
      return this;
    }
    this.radiusBuilderNumber = new NumberVisualValueDimensionBuilder();
    radius(this.radiusBuilderNumber);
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
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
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
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
   */
  xNumeric(x: null): this;
  xNumeric(x: (x: NumberChartPositionDimensionBuilder<Datum>) => void): this;
  xNumeric(
    x: ((x: NumberChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (x === null) {
      this.xBuilderNumeric = undefined;
      return this;
    }
    this.xBuilderNumeric = new NumberChartPositionDimensionBuilder<Datum>();
    x(this.xBuilderNumeric);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
   */
  xOrdinal(x: null): this;
  xOrdinal(
    x: (x: OrdinalChartPositionDimensionBuilder<Datum, XOrdinalDomain>) => void
  ): this;
  xOrdinal(
    x:
      | ((
          x: OrdinalChartPositionDimensionBuilder<Datum, XOrdinalDomain>
        ) => void)
      | null
  ): this {
    if (x === null) {
      this.xBuilderOrdinal = undefined;
      return this;
    }
    this.xBuilderOrdinal = new OrdinalChartPositionDimensionBuilder<
      Datum,
      XOrdinalDomain
    >();
    x(this.xBuilderOrdinal);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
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
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
   */
  yNumeric(y: null): this;
  yNumeric(y: (y: NumberChartPositionDimensionBuilder<Datum>) => void): this;
  yNumeric(
    y: ((y: NumberChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (y === null) {
      this.yBuilderNumeric = undefined;
      return this;
    }
    this.yBuilderNumeric = new NumberChartPositionDimensionBuilder<Datum>();
    y(this.yBuilderNumeric);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using numeric data.
   */
  yOrdinal(y: null): this;
  yOrdinal(
    y: (y: OrdinalChartPositionDimensionBuilder<Datum, YOrdinalDomain>) => void
  ): this;
  yOrdinal(
    y:
      | ((
          y: OrdinalChartPositionDimensionBuilder<Datum, YOrdinalDomain>
        ) => void)
      | null
  ): this {
    if (y === null) {
      this.yBuilderOrdinal = undefined;
      return this;
    }
    this.yBuilderOrdinal = new OrdinalChartPositionDimensionBuilder<
      Datum,
      YOrdinalDomain
    >();
    y(this.yBuilderOrdinal);
    return this;
  }

  /**
   * REQUIRED. Validates and builds the configuration object for the bars that can be passed to BarsComponent.
   *
   * The user must call this at the end of the chain of methods to build the configuration object.
   */
  getConfig(): DotsConfig<Datum, XOrdinalDomain, YOrdinalDomain> {
    this.validateBuilder();
    const fillName = 'Dots Fill';
    const radiusName = 'Dots Radius';
    const xName = 'Dots X';
    const yName = 'Dots Y';
    const ordinalFillBuilder =
      this.fillBuilderCategorical ?? this.fillBuilderConst;
    const ordinalRadiusBuilder =
      this.radiusBuilderCategorical ?? this.radiusBuilderConst;
    return resolveDots({
      marksClass: 'vic-dots',
      data: this._data,
      datumClass: this._datumClass,
      fill: ordinalFillBuilder
        ? ordinalFillBuilder._buildSpec(fillName, {
            range: schemeTableau10,
            valueAccessor: () => '',
          })
        : this.fillBuilderNumber._buildSpec(fillName),
      mixBlendMode: this._mixBlendMode,
      opacity: this._opacity,
      pointerDetectionRadius: this._pointerDetectionRadius,
      radius: ordinalRadiusBuilder
        ? ordinalRadiusBuilder._buildSpec(radiusName, {
            valueAccessor: () => '',
          })
        : this.radiusBuilderNumber._buildSpec(radiusName),
      stroke: this.strokeBuilder?._build(),
      x: this.xBuilderDate
        ? this.xBuilderDate._buildSpec(xName)
        : this.xBuilderNumeric
          ? this.xBuilderNumeric._buildSpec(xName)
          : this.xBuilderOrdinal._buildSpec('point', xName),
      y: this.yBuilderDate
        ? this.yBuilderDate._buildSpec(yName)
        : this.yBuilderNumeric
          ? this.yBuilderNumeric._buildSpec(yName)
          : this.yBuilderOrdinal._buildSpec('point', yName),
    });
  }

  protected override validateBuilder(): void {
    super.validateBuilder('Dots');
    const fillBuilders = [
      this.fillBuilderCategorical,
      this.fillBuilderNumber,
      this.fillBuilderConst,
    ];
    const numFillBuilders = fillBuilders.filter(
      (builder) => builder !== undefined
    ).length;
    if (numFillBuilders === 0) {
      this.fillBuilderCategorical = new OrdinalVisualValueDimensionBuilder();
      this.fillBuilderCategorical.range([schemeTableau10[0]]);
    }
    if (numFillBuilders > 1) {
      throw new Error(
        `Dots Builder: Only one fill method can be called with a truthy value. Currently ${numFillBuilders} are called.`
      );
    }
    const radiusBuilders = [
      this.radiusBuilderCategorical,
      this.radiusBuilderNumber,
      this.radiusBuilderConst,
    ];
    const numRadiusBuilders = radiusBuilders.filter(
      (builder) => builder !== undefined
    ).length;
    if (numRadiusBuilders === 0) {
      this.radiusBuilderCategorical = new OrdinalVisualValueDimensionBuilder();
      this.radiusBuilderCategorical.range([2]);
    }
    if (numRadiusBuilders > 1) {
      throw new Error(
        `Dots Builder: Only one radius method can be called with a truthy value. Currently ${numRadiusBuilders} are called.`
      );
    }
    if (
      +!!this.xBuilderNumeric +
        +!!this.xBuilderDate +
        +!!this.xBuilderOrdinal !==
      1
    ) {
      throw new Error(
        'Dots Builder: Exactly one X dimension is required. Please use one of `xDate`, `xNumeric`, or `xOrdinal` to set it.'
      );
    }
    if (
      +!!this.yBuilderNumeric +
        +!!this.yBuilderDate +
        +!!this.yBuilderOrdinal !==
      1
    ) {
      throw new Error(
        'Dots Builder: Exactly one Y dimension is required. Please use one of `yDate`, `yNumeric`, or `yOrdinal` to set it.'
      );
    }
  }
}
