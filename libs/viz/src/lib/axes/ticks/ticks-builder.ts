import { AxisTimeInterval } from 'd3';
import { TickWrapBuilder } from './tick-wrap/tick-wrap-builder';
import { TickFormat } from './format-tick';
import { DateTicks, QuantitativeTicks, Ticks } from './ticks';

/** The defaults that differ between ordinal, quantitative and date axes. */
export interface AxisSpecificTickBuilderOptions<Tick> {
  readonly _format: TickFormat<Tick>;
  readonly _sizeOuter: number;
}

const DEFAULT = {
  _class: () => '',
  _labelsStroke: 'none',
  _labelsStrokeOpacity: 1,
  _labelsStrokeWidth: 3,
};

/** The defaults of quantitative and date axes. */
const CONTINUOUS_DEFAULT = {
  _spacing: 40,
};

export class TicksBuilder<Tick> {
  protected _class: (d: Tick) => string = DEFAULT._class;
  protected _fontSize: number | undefined;
  protected _format: TickFormat<Tick> | undefined;
  protected _labelsDisplay = true;
  protected _rotate: number | undefined;
  protected _labelsStroke = DEFAULT._labelsStroke;
  protected _labelsStrokeOpacity = DEFAULT._labelsStrokeOpacity;
  protected _labelsStrokeWidth = DEFAULT._labelsStrokeWidth;
  protected _marksDisplay = true;
  protected _size: number | undefined;
  protected _sizeInner: number | undefined;
  protected _sizeOuter: number | undefined;
  protected wrapBuilder: TickWrapBuilder | undefined;

  constructor(options: Partial<AxisSpecificTickBuilderOptions<Tick>>) {
    this._format = options._format;
    this._sizeOuter = options._sizeOuter;
  }

  /**
   * OPTIONAL. Provides a class on the SVG G element that corresponds to a single tick.
   *
   * Note that if the resultant string has spaces in the name, multiple classes will be applied. For example, if the class is 'North Carolina', the element will have the classes 'North' and 'Carolina'.
   */
  class(value: null): this;
  class(value: string): this;
  class(value: (d: Tick) => string): this;
  class(value: ((d: Tick) => string) | string | null): this {
    if (value === null) {
      this._class = DEFAULT._class;
      return this;
    }
    if (typeof value === 'string') {
      this._class = () => value;
      return this;
    }
    this._class = value;
    return this;
  }

  /**
   * OPTIONAL. Sets the font size of the tick labels.
   *
   * @param value - The font size of the tick labels, in px.
   *
   * If not called, the default font size is D3's default, which is 10px.
   */
  fontSize(value: number | null): this {
    if (value === null) {
      this._fontSize = undefined;
      return this;
    }
    this._fontSize = value;
    return this;
  }

  /**
   * OPTIONAL. Specifies how tick labels will be formatted. The format can be a string or a function.
   *
   * @param value - Either a D3 format string, a function that takes a value and returns a string, or `null` to unset the format. On a date axis, the string is a D3 time format string, such as `'%Y'`, and dates are formatted in UTC.
   *
   * If not called, the default value for quantitative axes is ',.1f'. If not called for a date axis, D3 chooses the format of each label from the interval between ticks, for example years, months or days. If not called for an ordinal axis, tick labels will be the unformatted ordinal value.
   */
  format(format: string): this;
  format(format: (value: Tick) => string): this;
  format(format: null): this;
  format(format: string | ((value: Tick) => string) | null): this {
    if (format === null) {
      this._format = undefined;
      return this;
    }
    this._format = format;
    return this;
  }

  /**
   * OPTIONAL. If false, tick labels will be removed.
   *
   * @param value - `true` to retain all tick labels, `false` to remove all tick labels.
   *
   * If not called, the default value is `true`.
   */
  labelsDisplay(value: boolean): this {
    this._labelsDisplay = value;
    return this;
  }

  /**
   * OPTIONAL. Sets the color of the stroke around the tick labels. Often used to improve the legibility of tick labels, for example, on dark backgrounds.
   *
   * @param value - The stroke of the tick labels.
   *
   * If not called, the default value is 'none'.
   */
  labelsStroke(value: string | null): this {
    if (value === null) {
      this._labelsStroke = DEFAULT._labelsStroke;
      return this;
    }
    this._labelsStroke = value;
    return this;
  }

  /**
   * OPTIONAL. Sets the opacity of the stroke applied around the tick labels.
   *
   * @param value - The opacity of the stroke around the tick labels.
   *
   * If not called, the default value is 1.
   */
  labelsStrokeOpacity(value: number | null): this {
    if (value === null) {
      this._labelsStrokeOpacity = DEFAULT._labelsStrokeOpacity;
      return this;
    }
    this._labelsStrokeOpacity = value;
    return this;
  }

  /**
   * OPTIONAL. Sets the width of the stroke around the tick labels. Often used to improve the legibility of tick labels, for example, on dark backgrounds.
   *
   * @param value - The width of the stroke around the tick labels.
   *
   * If not called, the default value is 3.
   */
  labelsStrokeWidth(value: number | null): this {
    if (value === null) {
      this._labelsStrokeWidth = DEFAULT._labelsStrokeWidth;
      return this;
    }
    this._labelsStrokeWidth = value;
    return this;
  }

  /**
   * OPTIONAL. If false, tick marks (lines) will be removed.
   *
   * @param value - `true` to retain all tick marks, `false` to remove all tick marks.
   *
   * If not called, the default value is `true`.
   */
  marksDisplay(value: boolean): this {
    this._marksDisplay = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the rotation of tick labels.
   *
   * @param value - The rotation of the tick labels in degrees, or `null` to unset the rotation.
   *
   * Positive values rotate the labels counterclockwise, negative values rotate them clockwise.
   *
   * If not called, ticks will not be rotated.
   */

  rotate(value: number | null): this {
    if (value === null) {
      this._rotate = undefined;
      return this;
    }
    this._rotate = value;
    return this;
  }

  /**
   * OPTIONAL. Sets the size of inner and outer tick marks.
   *
   * @param value - The size of the ticks, in px.
   *
   * If not called or called with `null`, the default size is the D3 default size.
   *
   * If specified, this value will override any values set by `sizeInner` or `sizeOuter`.
   */
  size(value: number | null): this {
    if (value === null) {
      this._size = undefined;
      return this;
    }
    this._size = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the length of the inner ticks drawn by D3. Does not apply to the outermost ticks.
   *
   * @param value - The length of the inner ticks in pixels, or `null` to unset the value.
   *
   * If not called or called with `null`, the default value is the D3 default size.
   *
   */
  sizeInner(value: number | null): this {
    if (value === null) {
      this._sizeInner = undefined;
      return this;
    }
    this._sizeInner = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the length of the square ends of the domain path drawn by D3.
   *
   * @param value - The length of the square ends of the domain path in pixels, or `null` to unset the value.
   *
   * If not called on ordinal axes, the default value is 0. If not called on quantitative axes, no modification is made to D3's default value.
   */
  sizeOuter(value: number | null): this {
    if (value === null) {
      this._sizeOuter = undefined;
      return this;
    }
    this._sizeOuter = value;
    return this;
  }

  /**
   * OPTIONAL. Specifies how tick labels will be wrapped.
   *
   * @param wrap - A callback that specifies how tick labels will be wrapped, or `null` to unset the wrapping.
   *
   * If not called, the tick labels will not be wrapped.
   */
  wrap(wrap: (wrap: TickWrapBuilder) => void): this;
  wrap(wrap: null): this;
  wrap(wrap: ((wrap: TickWrapBuilder) => void) | null): this {
    if (wrap === null) {
      this.wrapBuilder = undefined;
      return this;
    }
    this.wrapBuilder = new TickWrapBuilder();
    wrap(this.wrapBuilder);
    return this;
  }

  _build(dimension: 'x' | 'y'): Ticks<Tick> {
    return {
      class: this._class,
      fontSize: this._fontSize,
      format: this._format,
      labelsDisplay: this._labelsDisplay,
      labelsStroke: this._labelsStroke,
      labelsStrokeOpacity: this._labelsStrokeOpacity,
      labelsStrokeWidth: this._labelsStrokeWidth,
      marksDisplay: this._marksDisplay,
      rotate: this._rotate,
      size: this._size,
      sizeInner: this._sizeInner,
      sizeOuter: this._sizeOuter,
      wrap: this.wrapBuilder?._build(dimension),
    };
  }
}

export class QuantitativeTicksBuilder<
  Tick extends number = number,
> extends TicksBuilder<Tick> {
  private _count: number | undefined;
  private _spacing = CONTINUOUS_DEFAULT._spacing;
  private _values: Tick[] | undefined;

  /**
   * OPTIONAL. Approximately specifies the number of ticks for the axis.
   *
   * @param value - The number of ticks to pass to D3's axis.ticks(), or null to unset the number of ticks.
   *
   * If not called, the number of ticks is about the length that the axis is drawn at, divided by `spacing`. The length excludes the chart's margins and follows the size that the chart is drawn at, which can differ from its configured size. With `viewbox` scaling, the length is in the units of the viewBox.
   *
   * Note that this number will be passed to D3's `ticks()` method and therefore it can be an approximate number of ticks.
   *
   * If this method is called, the passed in number of ticks will be validated against the data domain and the value formatter for the axis. If the number of ticks is not valid—for example, if the ticks are formatted with ',.0f', the values run from 0 to 3, and this method is called with 10, a valid number will be used instead.
   */
  count(value: number | null): this {
    if (value === null) {
      this._count = undefined;
      return this;
    }
    this._count = value;
    return this;
  }

  /**
   * OPTIONAL. Specifies an approximate spacing between ticks, in pixels.
   *
   * @param value - The spacing between ticks in pixels, or null to restore the default.
   *
   * The number of ticks is about the length that the axis is drawn at, divided by this value.
   *
   * If not called, the default value is 40. If `count` is set, this value will be ignored.
   */
  spacing(value: number | null): this {
    if (value === null) {
      this._spacing = CONTINUOUS_DEFAULT._spacing;
      return this;
    }
    this._spacing = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the values that will show up as ticks on the axis.
   *
   * @param values - An array of quantitative values to pass to D3's axis.tickValues(), or null to unset the tick values.
   *
   */
  values(values: Tick[] | null): this {
    if (values === null) {
      this._values = undefined;
      return this;
    }
    this._values = values;
    return this;
  }

  override _build(dimension: 'x' | 'y'): QuantitativeTicks<Tick> {
    return {
      class: this._class,
      count: this._count,
      fontSize: this._fontSize,
      format: this._format,
      labelsDisplay: this._labelsDisplay,
      labelsStroke: this._labelsStroke,
      labelsStrokeOpacity: this._labelsStrokeOpacity,
      labelsStrokeWidth: this._labelsStrokeWidth,
      marksDisplay: this._marksDisplay,
      rotate: this._rotate,
      size: this._size,
      sizeInner: this._sizeInner,
      sizeOuter: this._sizeOuter,
      spacing: this._spacing,
      values: this._values,
      wrap: this.wrapBuilder?._build(dimension),
    };
  }
}

export class DateTicksBuilder extends TicksBuilder<Date> {
  private _count: number | AxisTimeInterval | undefined;
  private _spacing = CONTINUOUS_DEFAULT._spacing;
  private _values: Date[] | undefined;

  /**
   * OPTIONAL. Specifies the number of ticks for the axis, or the time interval between them.
   *
   * @param value - The approximate number of ticks, or a D3 time interval such as `utcYear.every(10)`, to pass to D3's axis.ticks(), or null to unset the number of ticks.
   *
   * If not called, the number of ticks is about the length that the axis is drawn at, divided by `spacing`. The length excludes the chart's margins and follows the size that the chart is drawn at, which can differ from its configured size. With `viewbox` scaling, the length is in the units of the viewBox.
   *
   * If this method is called with a number and the format is a date format string, the number will be validated against the data domain. If the number of ticks is not valid—for example, if the ticks are formatted with %Y, there are three years of values in the data, and this method is called with 10—a valid number will be used instead.
   */
  count(value: number | AxisTimeInterval | null): this {
    if (value === null) {
      this._count = undefined;
      return this;
    }
    this._count = value;
    return this;
  }

  /**
   * OPTIONAL. Specifies an approximate spacing between ticks, in pixels.
   *
   * @param value - The spacing between ticks in pixels, or null to restore the default.
   *
   * The number of ticks is about the length that the axis is drawn at, divided by this value.
   *
   * If not called, the default value is 40. If `count` is set, this value will be ignored.
   */
  spacing(value: number | null): this {
    if (value === null) {
      this._spacing = CONTINUOUS_DEFAULT._spacing;
      return this;
    }
    this._spacing = value;
    return this;
  }

  /**
   * OPTIONAL. Determines the dates that will show up as ticks on the axis. Dates outside the domain of the axis are not drawn.
   *
   * @param values - An array of dates to pass to D3's axis.tickValues(), or null to unset the tick values.
   */
  values(values: Date[] | null): this {
    if (values === null) {
      this._values = undefined;
      return this;
    }
    this._values = values;
    return this;
  }

  override _build(dimension: 'x' | 'y'): DateTicks {
    return {
      ...super._build(dimension),
      count: this._count,
      spacing: this._spacing,
      values: this._values,
    };
  }
}
