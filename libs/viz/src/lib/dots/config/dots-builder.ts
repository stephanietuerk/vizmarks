import { Injectable } from '@angular/core';
import { schemeTableau10 } from 'd3';
import { safeAssign } from 'vizmarks-app-kit';
import { DataValue } from '../../core';
import { DateChartPositionDimensionBuilder } from '../../data-dimensions/continuous/date-chart-position/date-chart-position-builder';
import { QuantitativeChartPositionDimensionBuilder } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-builder';
import { QuantitativeVisualValueDimensionBuilder } from '../../data-dimensions/continuous/quantitative-visual-value/quantitative-visual-value-builder';
import { OrdinalChartPositionDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-chart-position/ordinal-chart-position-builder';
import { CategoricalVisualValueDimensionBuilder } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { PrimaryMarksBuilder } from '../../marks/primary-marks/config/primary-marks-builder';
import { StrokeBuilder } from '../../stroke/stroke-builder';
import { VisualValueSpec } from '../../data-dimensions/visual-value';
import { DotsConfig } from './dots-config';
import { DotsSpec } from './dots-spec';
import { resolveDots } from './resolve-dots';

const DEFAULT = {
  _pointerDetectionRadius: 12,
  _opacity: 1,
};

const DEFAULT_RADIUS = 2;

@Injectable()
export class VicDotsConfigBuilder<
  Datum,
  XOrdinalDomain extends DataValue = string,
  YOrdinalDomain extends DataValue = string,
> extends PrimaryMarksBuilder<Datum> {
  private _opacity: number;
  private _pointerDetectionRadius: number;
  private fillBuilderCategorical:
    CategoricalVisualValueDimensionBuilder<Datum, string, string> | undefined;
  private fillBuilderQuantitative:
    QuantitativeVisualValueDimensionBuilder<Datum, string> | undefined;
  private fillBuilderConst:
    CategoricalVisualValueDimensionBuilder<Datum, string, string> | undefined;
  private radiusBuilderCategorical:
    CategoricalVisualValueDimensionBuilder<Datum, string, number> | undefined;
  private radiusBuilderQuantitative:
    QuantitativeVisualValueDimensionBuilder<Datum, number> | undefined;
  private radiusBuilderConst:
    CategoricalVisualValueDimensionBuilder<Datum, string, number> | undefined;
  private strokeBuilder: StrokeBuilder | undefined;
  private xBuilderQuantitative:
    QuantitativeChartPositionDimensionBuilder<Datum> | undefined;
  private xBuilderDate: DateChartPositionDimensionBuilder<Datum> | undefined;
  private xBuilderOrdinal:
    OrdinalChartPositionDimensionBuilder<Datum, XOrdinalDomain> | undefined;
  private yBuilderQuantitative:
    QuantitativeChartPositionDimensionBuilder<Datum> | undefined;
  private yBuilderDate: DateChartPositionDimensionBuilder<Datum> | undefined;
  private yBuilderOrdinal:
    OrdinalChartPositionDimensionBuilder<Datum, YOrdinalDomain> | undefined;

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
  fillQuantitative(
    fill:
      | ((fill: QuantitativeVisualValueDimensionBuilder<Datum, string>) => void)
      | null
  ): this {
    if (fill === null) {
      this.fillBuilderQuantitative = undefined;
      return this;
    }
    this.fillBuilderQuantitative =
      new QuantitativeVisualValueDimensionBuilder();
    fill(this.fillBuilderQuantitative);
    return this;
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
  stroke(stroke: ((stroke: StrokeBuilder) => void) | null): this {
    if (stroke === null) {
      this.strokeBuilder = undefined;
      return this;
    }
    this.strokeBuilder = new StrokeBuilder();
    stroke(this.strokeBuilder);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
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
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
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
    return resolveDots({
      marksClass: 'vic-dots',
      data: this.getRequiredData('Dots'),
      datumClass: this._datumClass,
      fill: this.buildFill(),
      mixBlendMode: this._mixBlendMode,
      opacity: this._opacity,
      pointerDetectionRadius: this._pointerDetectionRadius,
      radius: this.buildRadius(),
      stroke: this.strokeBuilder?._build(),
      x: this.buildX(),
      y: this.buildY(),
    });
  }

  private buildFill(): VisualValueSpec<Datum, string> {
    this.validateAtMostOne('fill', [
      this.fillBuilderCategorical,
      this.fillBuilderQuantitative,
      this.fillBuilderConst,
    ]);
    const name = 'Dots Fill';
    if (this.fillBuilderQuantitative) {
      return this.fillBuilderQuantitative._build(name);
    }
    const builder =
      this.fillBuilderCategorical ??
      this.fillBuilderConst ??
      new CategoricalVisualValueDimensionBuilder<Datum, string, string>().range(
        [schemeTableau10[0]]
      );
    return builder._build(name, {
      range: schemeTableau10,
      valueAccessor: () => '',
    });
  }

  private buildRadius(): VisualValueSpec<Datum, number> {
    this.validateAtMostOne('radius', [
      this.radiusBuilderCategorical,
      this.radiusBuilderQuantitative,
      this.radiusBuilderConst,
    ]);
    const name = 'Dots Radius';
    if (this.radiusBuilderQuantitative) {
      return this.radiusBuilderQuantitative._build(name);
    }
    const builder =
      this.radiusBuilderCategorical ??
      this.radiusBuilderConst ??
      new CategoricalVisualValueDimensionBuilder<Datum, string, number>().range(
        [DEFAULT_RADIUS]
      );
    return builder._build(name, { valueAccessor: () => '' });
  }

  private buildX(): DotsSpec<Datum, XOrdinalDomain, YOrdinalDomain>['x'] {
    const name = 'Dots X';
    const specs = [
      this.xBuilderDate?._build(name),
      this.xBuilderQuantitative?._build(name),
      this.xBuilderOrdinal?._build('point', name),
    ].filter((spec) => spec !== undefined);
    if (specs.length !== 1) {
      throw new Error(
        'Dots Builder: Exactly one X dimension is required. Please use one of `xDate`, `xQuantitative`, or `xOrdinal` to set it.'
      );
    }
    return specs[0];
  }

  private buildY(): DotsSpec<Datum, XOrdinalDomain, YOrdinalDomain>['y'] {
    const name = 'Dots Y';
    const specs = [
      this.yBuilderDate?._build(name),
      this.yBuilderQuantitative?._build(name),
      this.yBuilderOrdinal?._build('point', name),
    ].filter((spec) => spec !== undefined);
    if (specs.length !== 1) {
      throw new Error(
        'Dots Builder: Exactly one Y dimension is required. Please use one of `yDate`, `yQuantitative`, or `yOrdinal` to set it.'
      );
    }
    return specs[0];
  }

  private validateAtMostOne(
    property: 'fill' | 'radius',
    builders: readonly unknown[]
  ): void {
    const numBuilders = builders.filter(
      (builder) => builder !== undefined
    ).length;
    if (numBuilders > 1) {
      throw new Error(
        `Dots Builder: Only one ${property} method can be called with a truthy value. Currently ${numBuilders} are called.`
      );
    }
  }
}
