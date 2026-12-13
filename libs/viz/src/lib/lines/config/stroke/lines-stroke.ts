import { OrdinalVisualValueSpec } from '../../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value-spec';
import { StrokeBase } from '../../../stroke/base/stroke-base';

/** What the user asked for of the stroke of lines. */
export interface LinesStrokeSpec<Datum> extends StrokeBase {
  readonly color: OrdinalVisualValueSpec<Datum, string, string>;
}
