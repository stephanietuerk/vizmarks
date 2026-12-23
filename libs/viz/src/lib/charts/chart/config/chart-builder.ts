import { Injectable } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { ElementSpacing } from '../../../core/types/layout';
import { ChartConfig } from './chart-config';

export type ScalingStrategy = 'fixed' | 'responsive-width' | 'viewbox';

export const CHART_SIZE = {
  scaledWidth: 800,
  viewBoxWidth: 800,
  minWidth: 320,
  aspectRatio: 16 / 9,
};

const DEFAULT = {
  _fixedHeight: false,
  _margin: { top: 36, right: 36, bottom: 36, left: 36 },
  _scalingStrategy: 'responsive-width' as ScalingStrategy,
  _transitionDuration: 250,
};

/**
 * Builds a configuration object for a ChartComponent.
 *
 * Must be added to a providers array in or above the component that consumes it if it is injected via the constructor. (e.g. `providers: [VicChartConfigBuilder]` in the component decorator)
 *
 */
@Injectable()
export class VicChartConfigBuilder {
  private _aspectRatio: number | null = null;
  private _fixedHeight: boolean;
  private _height: number | null = null;
  private _margin: ElementSpacing;
  private _minWidth: number | null = null;
  private _scalingStrategy: ScalingStrategy;
  private _transitionDuration: number;
  private _width: number | null = null;

  constructor() {
    safeAssign(this, DEFAULT);
    this._margin = { ...DEFAULT._margin };
  }

  /**
   * OPTIONAL. Determines the aspect ratio (width / height) of the chart.
   *
   * If scaling strategy is 'responsive-width' or 'fixed', this value is used with maxWidth to set the height of the chart. Has no effect if maxHeight is set.
   *
   * If scaling strategy is 'viewbox', sets the aspect ratio of the viewBox, regardless of whether maxWidth or maxHeight are set.
   *
   * @param value - The aspect ratio (width / height) of the chart.
   *
   * If not called or called with `null`, a default value of 16/9 will be used.
   */
  aspectRatio(value: number | null): this {
    this._aspectRatio = value;
    return this;
  }

  /**
   * OPTIONAL. If set to true and used with 'responsive-width' scaling strategy, height will be fixed and not derived from aspect ratio.
   *
   * Has no effect if scaling strategy is 'fixed' or 'viewbox'.
   */
  fixedHeight(value: boolean): this {
    this._fixedHeight = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the margin that will be established between the edges of the svg and the svg's contents, in px.
   *
   * @param value - The margin that will be established between the edges of the svg and the svg's contents, in px. If called with null, a default value of `{ top: 36, right: 36, bottom: 36, left: 36 }` will be used.
   */
  margin(
    value: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    } | null
  ): this {
    this._margin = value === null ? { ...DEFAULT._margin } : value;
    return this;
  }

  /**
   * OPTIONAL. If scaling strategy is 'responsive-width', determines the maximum height of the chart. This will override any provided aspect ratio.
   *
   * If scaling strategy is 'viewbox', limits the height of the chart's container. The aspect ratio of the viewBox does not change, so if the limit is reached, the chart is scaled down and centered within the width of the container.
   *
   * If scaling strategy is 'fixed', sets the fixed height of the chart.
   *
   * @param value - The maximum height of the chart, in px. If chart size is static, the fixed height of the chart. If not called or called with `null`, chart height will be set via aspect ratio.
   */
  maxHeight(value: number | null): this {
    this._height = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the maximum width of the chart, or its fixed width if scaling strategy is 'fixed'.
   *
   * If scaling strategy is 'responsive-width' and maxHeight is set, this value is also used with maxHeight to determine the aspect ratio of the chart, which will be maintained on resizing unless fixedHeight is true.
   *
   * If scaling strategy is 'viewbox', limits the width of the chart's container. The aspect ratio of the viewBox does not change.
   *
   * @param value - The maximum width of the chart, in px. If scaling strategy is 'fixed', the fixed width of the chart.
   *
   * If not called or called with `null`, a default value of 800 will be used if scaling strategy is 'responsive-width' or 'fixed'.
   *
   * If scaling strategy is 'viewbox', there is no default value, and the chart will fill the width of its parent.
   */
  maxWidth(value: number | null): this {
    this._width = value;
    return this;
  }

  /**
   * OPTIONAL. If scaling strategy is responsive-width or viewbox, sets the minimum width of the chart.
   *
   * If scaling strategy is fixed, sets the minimum width of the chart's container, but not of the svg, whose width is set by maxWidth.
   *
   * If scaling strategy is responsive-width or fixed and this value is larger than maxWidth, the two values are swapped.
   *
   * @param value - The minimum width of the chart, in px. If not called or called with `null`, a default value of 320, or the value of maxWidth if it is smaller than 320, will be used if scaling strategy is responsive-width.
   *
   * If scaling strategy is fixed or viewbox, there is no default value, and no minimum width will be set.
   */
  minWidth(value: number | null): this {
    this._minWidth = value;
    return this;
  }

  /**
   * OPTIONAL. Determines how the chart scales in response to container or window size changes.
   *
   * Default value, if not called, is 'responsive-width'.
   *
   * @param value - One of:
   * - 'fixed': Chart dimensions remain constant. Width and height are fixed. Dimensions can be set with maxWidth and maxHeight.
   * - 'responsive-width': Chart width responds to container; height is derived via aspect ratio, unless fixedHeight is true.
   * - 'viewbox': Chart is scaled entirely via SVG viewBox. All resizing behavior is controlled through CSS.
   */
  scalingStrategy(value: ScalingStrategy): this {
    this._scalingStrategy = value;
    return this;
  }

  /**
   * OPTIONAL. A time duration for all transitions in the chart, in ms.
   *
   * @param value - The time duration for all transitions in the chart, in ms. If not called or called with null, a default value of 250 will be used.
   */
  transitionDuration(value: number | null): this {
    this._transitionDuration =
      value === null ? DEFAULT._transitionDuration : value;
    return this;
  }

  getConfig(): ChartConfig {
    const { aspectRatio, height, minWidth, width } = this.getResolvedSizing();

    return new ChartConfig({
      aspectRatio,
      height,
      isFixedHeight: this._fixedHeight,
      margin: this._margin,
      minWidth,
      scalingStrategy: this._scalingStrategy,
      transitionDuration: this._transitionDuration,
      width,
      viewBoxX: CHART_SIZE.viewBoxWidth,
      viewBoxY:
        CHART_SIZE.viewBoxWidth / (this._aspectRatio ?? CHART_SIZE.aspectRatio),
    });
  }

  /**
   * Applies defaults to, and derives missing values from, the sizes set by the user.
   *
   * Does not change the builder, so that calculated values cannot affect later calls to getConfig.
   */
  private getResolvedSizing(): Pick<
    ChartConfig,
    'aspectRatio' | 'height' | 'minWidth' | 'width'
  > {
    if (this._scalingStrategy === 'viewbox') {
      return {
        aspectRatio: this._aspectRatio,
        height: this._height,
        minWidth: this._minWidth,
        width: this._width,
      };
    }

    let width = this._width ?? CHART_SIZE.scaledWidth;
    let minWidth =
      this._minWidth ??
      (this._scalingStrategy === 'responsive-width'
        ? Math.min(CHART_SIZE.minWidth, width)
        : null);
    const height =
      this._height ?? width / (this._aspectRatio ?? CHART_SIZE.aspectRatio);

    if (minWidth !== null && minWidth > width) {
      console.warn(
        `[vic-chart] The configured minWidth (${minWidth}px) cannot be larger than the configured width (${width}px). The values have been swapped.`
      );
      [minWidth, width] = [width, minWidth];
    }

    const aspectRatio =
      this._scalingStrategy === 'responsive-width' && !this._fixedHeight
        ? width / height
        : this._aspectRatio;

    return { aspectRatio, height, minWidth, width };
  }
}
