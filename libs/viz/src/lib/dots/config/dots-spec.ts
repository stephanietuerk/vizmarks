import { DataValue } from '../../core/types/values';
import { ChartPositionSpec } from '../../data-dimensions/chart-position';
import { VisualValueSpec } from '../../data-dimensions/visual-value';
import { Stroke } from '../../stroke/stroke';

/** What the user asked for, as made by a dots config builder. Never changed after it is made. */
export interface DotsSpec<
  Datum,
  XCategoricalDomain extends DataValue = string,
  YCategoricalDomain extends DataValue = string,
> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly data: readonly Datum[];
  readonly datumClass: (d: Datum, i: number) => string;
  readonly fill: VisualValueSpec<Datum, string>;
  readonly opacity: number;
  readonly pointerDetectionRadius: number;
  readonly radius: VisualValueSpec<Datum, number>;
  readonly stroke: Stroke | undefined;
  readonly x: ChartPositionSpec<Datum, XCategoricalDomain>;
  readonly y: ChartPositionSpec<Datum, YCategoricalDomain>;
}
