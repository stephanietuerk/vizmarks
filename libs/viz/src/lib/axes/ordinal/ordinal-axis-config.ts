import { DataValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { AxisSide, XAxisSide, YAxisSide } from '../side/axis-side';

export interface VicOrdinalAxisConfig<
  Tick extends DataValue,
  Side extends AxisSide = AxisSide,
> extends XyAxisConfig<Tick, Side> {
  readonly kind: 'ordinal';
}

export type VicXOrdinalAxisConfig<Tick extends DataValue> =
  VicOrdinalAxisConfig<Tick, XAxisSide>;

export type VicYOrdinalAxisConfig<Tick extends DataValue> =
  VicOrdinalAxisConfig<Tick, YAxisSide>;
