import { BarsConfig, StackedBarsLayout } from '../../bars/config/bars-config';
import { DataValue } from '../../core/types/values';

export type StackedBarsConfig<
  Datum,
  TOrdinalValue extends DataValue,
> = BarsConfig<Datum, TOrdinalValue, StackedBarsLayout<TOrdinalValue>>;
