import { BarsConfig, GroupedBarsLayout } from '../../bars/config/bars-config';
import { DataValue } from '../../core/types/values';

export type GroupedBarsConfig<
  Datum,
  TOrdinalValue extends DataValue,
> = BarsConfig<Datum, TOrdinalValue, GroupedBarsLayout>;
