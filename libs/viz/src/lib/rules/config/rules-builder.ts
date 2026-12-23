import { Injectable } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { VicAuxMarksBuilder } from '../../marks/aux-marks/config/aux-marks-builder';
import { DataValue } from '../../core/types/values';
import { StrokeBuilder } from '../../stroke/stroke-builder';
import { RulesLabelsBuilder } from './labels/rules-labels-builder';
import { RulesConfig } from './rules-config';
import {
  HORIZONTAL_RULE_DIMENSIONS,
  RulesDimensions,
  VERTICAL_RULE_DIMENSIONS,
} from './rules-dimensions';
import { RulesBandPosition } from './rules-options';

const DEFAULT_BAND_POSITION: RulesBandPosition = 'center';

const DEFAULT = {
  _bandPosition: DEFAULT_BAND_POSITION,
  _color: () => '#cccccc',
};

@Injectable()
export class VicRulesConfigBuilder<
  Datum extends DataValue,
> extends VicAuxMarksBuilder<Datum> {
  protected _bandPosition: RulesBandPosition;
  protected _color: (d: Datum) => string;
  protected _data: Datum[];
  protected dimensions: RulesDimensions;
  protected _orientation: 'horizontal' | 'vertical';
  private labelsBuilder: RulesLabelsBuilder<Datum>;
  private strokeBuilder: StrokeBuilder;

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Determines where a rule on a band scale is drawn within the band of its value.
   *
   * @param bandPosition - `'start'`, `'center'` or `'end'` of the band, or `null` to unset the band position.
   *
   * If not called, or called with `null`, the default value is `'center'`.
   *
   * Rules on a point scale, and on quantitative and date scales, are not affected, because their values have no band.
   */
  bandPosition(bandPosition: RulesBandPosition | null): this {
    this._bandPosition = bandPosition ?? DEFAULT_BAND_POSITION;
    return this;
  }

  /**
   * OPTIONAL. Sets the color of the rule.
   *
   * @default #cccccc.
   */
  color(color: string | ((d: Datum) => string)): this {
    if (typeof color === 'string') {
      this._color = () => color;
    } else {
      this._color = color;
    }
    return this;
  }

  /**
   * REQUIRED. Sets the data that will be used to render the rules.
   *
   * This component is not a Primary Marks component, so this data will not affect chart-level scales.
   *
   * @param data The values at which to draw rules: numbers or dates on a quantitative or date scale, or values in the domain of an ordinal scale. A rule whose value is not in the domain of an ordinal scale is not drawn.
   */
  data(data: Datum[]): this {
    this._data = data;
    return this;
  }

  /**
   * OPTIONAL. A config for the behavior of the rule labels.
   */
  labels(): this;
  labels(labels: null): this;
  labels(labels: (labels: RulesLabelsBuilder<Datum>) => void): this;
  labels(labels?: ((labels: RulesLabelsBuilder<Datum>) => void) | null): this {
    if (labels === null) {
      this.labelsBuilder = undefined;
      return this;
    }
    this.labelsBuilder = new RulesLabelsBuilder();
    labels?.(this.labelsBuilder);
    return this;
  }

  /**
   * REQUIRED. Sets the orientation of the rule.
   */
  orientation(orientation: 'horizontal' | 'vertical'): this {
    this._orientation = orientation;
    this.dimensions =
      orientation === 'horizontal'
        ? HORIZONTAL_RULE_DIMENSIONS
        : VERTICAL_RULE_DIMENSIONS;
    return this;
  }

  /**
   * OPTIONAL. A config for the behavior of the rule stroke.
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
   * REQUIRED. Builds the configuration object for the RuleComponent.
   */
  getConfig(): RulesConfig<Datum> {
    this.validateBuilder();
    return new RulesConfig({
      marksClass: 'vic-rules',
      bandPosition: this._bandPosition,
      color: this._color,
      data: this._data,
      datumClass: this._class,
      dimensions: this.dimensions,
      labels: this.labelsBuilder?._build(),
      mixBlendMode: this._mixBlendMode,
      stroke: this.strokeBuilder._build(),
    });
  }

  protected validateBuilder(): void {
    if (this.data === undefined) {
      throw new Error('Data is required for the Rules component.');
    }
    if (this.strokeBuilder === undefined) {
      this.initStrokeBuilder();
    }
    if (this.labelsBuilder) {
      this.labelsBuilder.validateBuilder(this._orientation, this._color);
    }
  }
}
