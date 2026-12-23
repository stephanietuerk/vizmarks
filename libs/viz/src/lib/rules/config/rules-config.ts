import { safeAssign } from 'vizmarks-app-kit';
import { XyMarksConfig } from '../../marks/xy-marks/xy-marks-config';
import { DataValue } from '../../core/types/values';
import { Stroke } from '../../stroke/stroke';
import { RulesLabels } from './labels/rules-labels';
import { RulesDimensions } from './rules-dimensions';
import { RulesBandPosition, RulesOptions } from './rules-options';

export class RulesConfig<Datum extends DataValue>
  extends XyMarksConfig<Datum>
  implements RulesOptions<Datum>
{
  bandPosition: RulesBandPosition;
  color: (d: Datum) => string;
  readonly dimensions: RulesDimensions;
  labels: RulesLabels<Datum> | undefined;
  stroke: Stroke;

  constructor(options: RulesOptions<Datum>) {
    super();
    safeAssign(this, options);
  }
}
