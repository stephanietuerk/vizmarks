import { Injectable } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { CurveFactory, curveLinear } from 'd3';
import { DataValue } from '../../core/types/values';
import { DateChartPositionDimensionBuilder } from '../../data-dimensions/continuous/date-chart-position/date-chart-position-builder';
import { OrdinalChartMultipleDimensionBuilder } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-builder';
import { QuantitativeChartPositionDimensionBuilder } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-builder';
import { PrimaryMarksBuilder } from '../../marks/primary-marks/config/primary-marks-builder';
import { PointMarkersBuilder } from '../../point-markers/point-markers-builder';
import { LinesStrokeBuilder } from '../config/stroke/lines-stroke-builder';
import { AreaFillsBuilder } from './area-fills/area-fills-builder';
import { LinesConfig } from './lines-config';
import { resolveLines } from './resolve-lines';

const DEFAULT = {
  _curve: curveLinear,
  _pointerDetectionRadius: 80,
  _lineLabelsFormat: (d: string) => d,
};

/**
 * Builds a configuration object for a LinesComponent.
 *
 * Must be added to a providers array in or above the component that consumes it if it is injected via the constructor. (e.g. `providers: [VicLinesBuilder]` in the component decorator)
 *
 * The generic parameter, Datum, is the type of the data that will be used to create the lines.
 */
@Injectable()
export class VicLinesConfigBuilder<Datum> extends PrimaryMarksBuilder<Datum> {
  private _curve: CurveFactory;
  private _labelLines = false;
  private _lineLabelsFormat: (d: string) => string;
  private _pointerDetectionRadius: number;
  private pointMarkersBuilder: PointMarkersBuilder<Datum> | undefined;
  private strokeBuilder: LinesStrokeBuilder<Datum> | undefined;
  private xDimensionBuilder:
    | QuantitativeChartPositionDimensionBuilder<Datum>
    | DateChartPositionDimensionBuilder<Datum>
    | undefined;
  private yDimensionBuilder:
    QuantitativeChartPositionDimensionBuilder<Datum> | undefined;
  private areaFillsBuilder: AreaFillsBuilder<Datum> | undefined;
  private multiplesDimensionBuilder:
    OrdinalChartMultipleDimensionBuilder<Datum, DataValue> | undefined;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. A config to set fill underneath lines.
   *
   * If no argument is provided, the default area fills will be created.
   *
   * To unset the area fills, call with `null`.
   */
  areaFills(
    areaFills?: ((areaFills: AreaFillsBuilder<Datum>) => void) | null
  ): this {
    if (areaFills === null) {
      this.areaFillsBuilder = undefined;
      return this;
    }
    this.areaFillsBuilder = new AreaFillsBuilder();
    areaFills?.(this.areaFillsBuilder);
    return this;
  }

  /**
   * OPTIONAL. A function passed to D3's [line.curve()]{@link https://github.com/d3/d3-shape#line_curve}
   *  method.
   *
   * @default [curveLinear]{@link https://github.com/d3/d3-shape#curveLinear}.
   */
  curve(curve: CurveFactory): this {
    this._curve = curve;
    return this;
  }

  /**
   * OPTIONAL. A boolean to determine if the line will be labeled.
   *
   * @default false
   */
  labelLines(labelLines: boolean): this {
    this._labelLines = labelLines;
    return this;
  }

  /**
   * OPTIONAL. A function that returns a string to be used as the label for a line. Can be used to modify the
   * line label string as needed.
   *
   * @default identity function.
   */
  lineLabelsFormat(lineLabelsFormat: (d: string) => string): this {
    this._lineLabelsFormat = lineLabelsFormat;
    return this;
  }

  /**
   * OPTIONAL. Specifies how values derived from `Datum` (may be type `string`, `number`, or `Date`) assign each datum to one chart of a set of charts, for small multiples.
   *
   * Bind the config in every chart of the set, and give each chart the value whose datums it draws with `[multiple]` on the chart, for example `@for (value of config.multiples.domain; track value) { <vic-xy-chart [multiple]="value"> ... }`. Every chart has the same x and y domains, which come from the datums of all of the charts.
   *
   * @param multiples - A function that specifies how values derived from `Datum` assign datums to charts, or `null` to unset the multiples dimension.
   *
   * If not called, the lines draw all of the data in every chart.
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
   * OPTIONAL. The distance from a point of a line within which the pointer finds the point, in px.
   *
   * This is used to ensure that a point is hovered, and shows a tooltip, only when a user's pointer is close to it. If 0, the closest point is found from anywhere between the axes.
   *
   * @default 80
   */
  pointerDetectionRadius(pointerDetectionRadius: number): this {
    this._pointerDetectionRadius = pointerDetectionRadius;
    return this;
  }

  /**
   * OPTIONAL. A config for the behavior of markers for each datum on the line.
   *
   * Creating this config will create markers on lines. If no argument is provided, the default markers will be created.
   */
  pointMarkers(
    pointMarkers?: ((pointMarkers: PointMarkersBuilder<Datum>) => void) | null
  ): this {
    if (pointMarkers === null) {
      this.pointMarkersBuilder = undefined;
      return this;
    }
    this.pointMarkersBuilder = new PointMarkersBuilder();
    pointMarkers?.(this.pointMarkersBuilder);
    return this;
  }

  /**
   * OPTIONAL. A config for the behavior of the line stroke.
   */
  stroke(stroke: ((stroke: LinesStrokeBuilder<Datum>) => void) | null): this {
    if (stroke === null) {
      this.strokeBuilder = undefined;
      return this;
    }
    this.strokeBuilder = new LinesStrokeBuilder();
    stroke(this.strokeBuilder);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using quantitative data.
   */
  xQuantitative(
    x: ((x: QuantitativeChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (x === null) {
      this.xDimensionBuilder = undefined;
      return this;
    }
    this.xDimensionBuilder =
      new QuantitativeChartPositionDimensionBuilder<Datum>();
    x(this.xDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's x dimension when using Date date.
   */
  xDate(
    x: ((x: DateChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (x === null) {
      this.xDimensionBuilder = undefined;
      return this;
    }
    this.xDimensionBuilder = new DateChartPositionDimensionBuilder<Datum>();
    x(this.xDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. A config for the behavior of the chart's y dimension.
   */
  y(
    y: ((y: QuantitativeChartPositionDimensionBuilder<Datum>) => void) | null
  ): this {
    if (y === null) {
      this.yDimensionBuilder = undefined;
      return this;
    }
    this.yDimensionBuilder =
      new QuantitativeChartPositionDimensionBuilder<Datum>();
    y(this.yDimensionBuilder);
    return this;
  }

  /**
   * REQUIRED. Builds the configuration object for the LinesComponent.
   */
  build(): LinesConfig<Datum> {
    const data = this.getRequiredData('Lines');
    if (!this.xDimensionBuilder) {
      throw new Error(
        'Lines Builder: X dimension is required. Please use method `createXQuantitativeDimension` or `createXDateDimension` to set it.'
      );
    }
    if (!this.yDimensionBuilder) {
      throw new Error(
        'Lines Builder: Y dimension is required. Please use method `createYDimension` to set it.'
      );
    }
    const strokeBuilder = this.strokeBuilder ?? new LinesStrokeBuilder<Datum>();
    return resolveLines({
      marksClass: 'vic-lines',
      curve: this._curve,
      data,
      datumClass: this._datumClass,
      labelLines: this._labelLines,
      lineLabelsFormat: this._lineLabelsFormat,
      mixBlendMode: this._mixBlendMode,
      pointerDetectionRadius: this._pointerDetectionRadius,
      pointMarkers: this.pointMarkersBuilder?._build(),
      stroke: strokeBuilder._build(),
      x: this.xDimensionBuilder._build('X'),
      y: this.yDimensionBuilder._build('Y'),
      areaFills: this.areaFillsBuilder?._build(),
      multiples: this.multiplesDimensionBuilder?._build('Multiples'),
    });
  }
}
