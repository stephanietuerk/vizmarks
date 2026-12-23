import { DataValue } from '../../../core/types/values';
import { AxisBaseline } from '../../baseline/axis-baseline';
import { Grid } from '../../grid/grid-config';
import { AxisLabel } from '../../label/axis-label';
import { AxisSide } from '../../side/axis-side';
import { Ticks } from '../../ticks/ticks';
import { AxisKind } from '../scale-mismatch';

/**
 * What the user asked for, as made by an axis config builder. Axes derive nothing from data, so
 *  unlike the config of a primary marks component it has no resolved half.
 */
export interface XyAxisConfig<
  Tick extends DataValue,
  Side extends AxisSide = AxisSide,
> {
  readonly kind: AxisKind;
  readonly side: Side;
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly baseline: AxisBaseline;
  readonly grid: Grid | undefined;
  readonly label: AxisLabel | undefined;
  readonly ticks: Ticks<Tick>;
}
