import { DataValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { AxisSide, XAxisSide, YAxisSide } from '../side/axis-side';

export interface VicCategoricalAxisConfig<
  Tick extends DataValue,
  Side extends AxisSide = AxisSide,
> extends XyAxisConfig<Tick, Side> {
  readonly kind: 'categorical';
}

export type VicXCategoricalAxisConfig<Tick extends DataValue> =
  VicCategoricalAxisConfig<Tick, XAxisSide>;

export type VicYCategoricalAxisConfig<Tick extends DataValue> =
  VicCategoricalAxisConfig<Tick, YAxisSide>;
