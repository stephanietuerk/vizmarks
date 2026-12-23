import { CategoricalVisualValueSpec } from '../../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-spec';
import { StrokeBase } from '../../../stroke/base/stroke-base';

/** What the user asked for of the stroke of lines. */
export interface LinesStrokeSpec<Datum> extends StrokeBase {
  readonly color: CategoricalVisualValueSpec<Datum, string, string>;
}
