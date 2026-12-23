import { InteractionState } from '../../../interaction/interaction-action';
import {
  ChartPoint,
  MarksInteraction,
} from '../../../interaction/marks-interaction';
import { TooltipPosition } from './position/tooltip-position';
import { HtmlTooltipSize } from './size/tooltip-size';

/**
 * What a tooltip is attached to: the `anchor` of the interaction, for example, the center of a
 *  bar, the pointer, or the point that a function returns. The point is in chart coordinates, as
 *  the `anchor` of the interaction is. The function runs again when a signal that it reads
 *  changes.
 */
export type HtmlTooltipAnchor<TInteraction = MarksInteraction> =
  'mark' | 'pointer' | ((interaction: TInteraction) => ChartPoint);

/**
 * The options of an `ng-template[vicHtmlTooltip]`. Made by `VicHtmlTooltipConfigBuilder`.
 *  `TInteraction` is what an `anchor` function receives.
 */
export interface HtmlTooltipConfig<TInteraction = MarksInteraction> {
  readonly anchor: HtmlTooltipAnchor<TInteraction>;
  readonly hasBackdrop: boolean;
  readonly panelClass: readonly string[];
  readonly pinOnClick: boolean;
  /** The placements to try, in order. The first one that fits in the window is used. */
  readonly positions: readonly TooltipPosition[];
  readonly size: HtmlTooltipSize;
}

/**
 * Options that depend on the interaction. Returning null shows no tooltip for it. Runs again
 *  when a signal that it reads changes.
 */
export type HtmlTooltipConfigFunction<TInteraction> = (
  interaction: TInteraction,
  state: InteractionState
) => HtmlTooltipConfig<TInteraction> | null;
