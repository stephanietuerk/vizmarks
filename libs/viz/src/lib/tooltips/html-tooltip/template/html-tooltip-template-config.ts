import { InteractionState } from '../../../interaction/interaction-action';
import { TooltipPosition } from '../config/position/tooltip-position';
import { HtmlTooltipSize } from '../config/size/tooltip-size';

/**
 * What a tooltip is attached to: the anchor of the mark's interaction, for example, the center
 *  of a bar, or the pointer.
 */
export type HtmlTooltipAnchor = 'mark' | 'pointer';

/** The options of an `ng-template[vicHtmlTooltip]`. Made by `VicHtmlTooltipTemplateConfigBuilder`. */
export interface HtmlTooltipTemplateConfig {
  readonly anchor: HtmlTooltipAnchor;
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
export type HtmlTooltipTemplateConfigFunction<TInteraction> = (
  interaction: TInteraction,
  state: InteractionState
) => HtmlTooltipTemplateConfig | null;
