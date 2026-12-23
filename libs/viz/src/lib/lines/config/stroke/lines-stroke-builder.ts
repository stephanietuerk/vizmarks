import { safeAssign } from 'vizmarks-app-kit';
import { schemeTableau10 } from 'd3';
import { CategoricalVisualValueDimensionBuilder } from '../../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { LinesStrokeSpec } from './lines-stroke';

const DEFAULT = {
  _dasharray: 'none',
  _linecap: 'round',
  _linejoin: 'round',
  _opacity: 1,
  _width: 2,
};

export class LinesStrokeBuilder<Datum> {
  private colorDimensionBuilder: CategoricalVisualValueDimensionBuilder<
    Datum,
    string,
    string
  >;
  private _dasharray: string;
  private _linecap: string;
  private _linejoin: string;
  private _opacity: number;
  private _width: number;

  constructor() {
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Creates a dimension that will control the color of the lines.
   *
   * If not provided, all lines will be colored with the first color in `d3.schemeTableau10`, the default `range` for the dimension.
   */
  color(color: null): this;
  color(
    color: (
      dimension: CategoricalVisualValueDimensionBuilder<Datum, string, string>
    ) => void
  ): this;
  color(
    color:
      | ((
          dimension: CategoricalVisualValueDimensionBuilder<
            Datum,
            string,
            string
          >
        ) => void)
      | null
  ): this {
    if (color === null) {
      this.colorDimensionBuilder = undefined;
      return this;
    }
    this.initColorDimensionBuilder();
    color(this.colorDimensionBuilder);
    return this;
  }

  private initColorDimensionBuilder() {
    this.colorDimensionBuilder = new CategoricalVisualValueDimensionBuilder();
  }

  /**
   * OPTIONAL. A value for the line's [stroke-dasharray]{@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-dasharray}
   *  attribute.
   *
   * @default 'none'
   */
  dasharray(dasharray: string): this {
    this._dasharray = dasharray;
    return this;
  }

  /**
   * OPTIONAL. A value for the line's [stroke-linecap]{@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-linecap}
   *  attribute.
   *
   * @default 'round'
   */
  linecap(linecap: string): this {
    this._linecap = linecap;
    return this;
  }

  /**
   * OPTIONAL. A value for the line's [stroke-linejoin]{@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-linejoin}
   *  attribute.
   *
   * @default 'round'
   */
  linejoin(linejoin: string): this {
    this._linejoin = linejoin;
    return this;
  }

  /**
   * OPTIONAL. A value for the line's [stroke-opacity]{@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-opacity}
   *  attribute.
   *
   * @default 1
   */
  opacity(opacity: number): this {
    this._opacity = opacity;
    return this;
  }

  /**
   * OPTIONAL. A value for the line's [stroke-width]{@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-width}
   *  attribute, in px.
   *
   * @default 2
   */
  width(width: number): this {
    this._width = width;
    return this;
  }

  /**
   * @internal This function is for internal use only and should never be called by the user.
   */
  _build(): LinesStrokeSpec<Datum> {
    this.validateBuilder();
    return {
      color: this.colorDimensionBuilder._build('Lines Stroke Color', {
        range: schemeTableau10,
        valueAccessor: () => '',
      }),
      dasharray: this._dasharray,
      linecap: this._linecap,
      linejoin: this._linejoin,
      opacity: this._opacity,
      width: this._width,
    };
  }

  validateBuilder(): void {
    if (!this.colorDimensionBuilder) {
      this.initColorDimensionBuilder();
    }
  }
}
