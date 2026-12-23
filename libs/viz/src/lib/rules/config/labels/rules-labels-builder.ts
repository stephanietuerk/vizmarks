import { safeAssign } from 'vizmarks-app-kit';
import { RulesLabels } from './rules-labels';

const DEFAULT = {
  _display: () => true,
  _dominantBaseline: 'middle',
};

/** The defaults that differ between horizontal and vertical rules. */
const POSITION_DEFAULTS = {
  horizontal: {
    offset: -12,
    position: (start: number, end: number) => end - 4,
    textAnchor: 'end',
  },
  vertical: {
    offset: 0,
    position: (start: number, end: number) => end - 12,
    textAnchor: 'middle',
  },
} as const;

export class RulesLabelsBuilder<Datum> {
  private _color: ((d: Datum) => string) | undefined;
  private _display: (d: Datum) => boolean;
  private _dominantBaseline:
    | 'middle'
    | 'text-after-edge'
    | 'text-before-edge'
    | 'central'
    | 'auto'
    | 'hanging'
    | 'ideographic'
    | 'alphabetic';
  private _value: (d: Datum) => string = (d) => `${d}`;
  private _offset: number | undefined;
  private _position:
    ((start: number, end: number, d: Datum) => number) | undefined;
  private _textAnchor: 'start' | 'middle' | 'end' | undefined;

  constructor() {
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. Set the color of the labels.
   *
   * If not provided, the color of the line will be used.
   *
   * To unset the color, pass `null`.
   */
  color(color: string | ((d: Datum) => string) | null) {
    if (color === null) {
      this._color = undefined;
      return this;
    }
    this._color = typeof color === 'string' ? () => color : color;
    return this;
  }

  /**
   * OPTIONAL. Set the display of the labels.
   *
   * If not provided, the labels will be displayed.
   *
   * @default true
   */
  display(display: boolean): this;
  display(display: (d: Datum) => boolean): this;
  display(display: boolean | ((d: Datum) => boolean)) {
    this._display = typeof display === 'boolean' ? () => display : display;
    return this;
  }

  /**
   * OPTIONAL. Set the dominant baseline of the labels.
   *
   * @default 'middle'
   */
  dominantBaseline(
    dominantBaseline:
      | 'middle'
      | 'text-after-edge'
      | 'text-before-edge'
      | 'central'
      | 'auto'
      | 'hanging'
      | 'ideographic'
      | 'alphabetic'
  ) {
    this._dominantBaseline = dominantBaseline;
    return this;
  }

  /**
   * OPTIONAL. Set the offset of the labels.
   *
   * @default -12 for horizontal orientation, 0 for vertical orientation
   */
  offset(offset: number) {
    this._offset = offset;
    return this;
  }

  /**
   * OPTIONAL. Set the position of the labels.
   *
   * @default end for horizontal orientation, end for vertical orientation
   */
  position(position: (start: number, end: number, d: Datum) => number) {
    this._position = position;
    return this;
  }

  /**
   * OPTIONAL. Set the text anchor of the labels.
   *
   * @default 'end' for horizontal orientation, 'middle' for vertical orientation
   */
  textAnchor(textAnchor: 'start' | 'middle' | 'end') {
    this._textAnchor = textAnchor;
    return this;
  }

  /**
   * OPTIONAL. Set the value of the labels.
   *
   * If not provided, the value of the rule will be used.
   */
  value(value: (d: Datum) => string) {
    this._value = value;
    return this;
  }

  /**
   * @internal This function is for internal use only and should never be called by the user.
   *
   * @param orientation The orientation of the rules, which the default position, offset and text anchor depend on.
   * @param ruleColor The color of the rules, used if the user has not set a color for the labels.
   */
  _build(
    orientation: 'horizontal' | 'vertical',
    ruleColor: (d: Datum) => string
  ): RulesLabels<Datum> {
    const defaults = POSITION_DEFAULTS[orientation];
    return new RulesLabels<Datum>({
      color: this._color ?? ruleColor,
      display: this._display,
      dominantBaseline: this._dominantBaseline,
      value: this._value,
      offset: this._offset ?? defaults.offset,
      position: this._position ?? defaults.position,
      textAnchor: this._textAnchor ?? defaults.textAnchor,
    });
  }
}
