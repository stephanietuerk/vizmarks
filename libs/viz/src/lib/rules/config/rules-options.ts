import { DataMarksOptions } from '../../marks/config/marks-options';
import { DataValue } from '../../core/types/values';
import { Stroke } from '../../stroke/stroke';
import { RulesLabels } from './labels/rules-labels';
import { RulesDimensions } from './rules-dimensions';

/** Where a rule on a band scale is drawn within the band of its value. */
export type RulesBandPosition = 'start' | 'center' | 'end';

export interface RulesOptions<
  Datum extends DataValue,
> extends DataMarksOptions<Datum> {
  bandPosition: RulesBandPosition;
  color: (d: Datum) => string;
  stroke: Stroke;
  dimensions: RulesDimensions;
  /** Undefined if the rules have no labels. */
  labels: RulesLabels<Datum> | undefined;
}
