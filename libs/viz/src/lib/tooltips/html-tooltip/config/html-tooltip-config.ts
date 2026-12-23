import { ActiveMarkState } from '../../../interaction/mark-action';
import { ChartPoint, MarkRecord } from '../../../interaction/mark-record';
import { TooltipPosition } from './position/tooltip-position';
import { HtmlTooltipSize } from './size/tooltip-size';

/**
 * What a tooltip is attached to: the `anchor` of the mark record, for example, the center of a
 *  bar, the pointer, or the point that a function returns. The point is in chart coordinates, as
 *  the `anchor` of the mark record is. The function runs again when a signal that it reads
 *  changes.
 */
export type HtmlTooltipAnchor<TMarkRecord = MarkRecord> =
  'mark' | 'pointer' | ((markRecord: TMarkRecord) => ChartPoint);

/**
 * The options of an `ng-template[vicHtmlTooltip]`. Made by `VicHtmlTooltipConfigBuilder`.
 *  `TMarkRecord` is what an `anchor` function receives.
 */
export interface HtmlTooltipConfig<TMarkRecord = MarkRecord> {
  readonly anchor: HtmlTooltipAnchor<TMarkRecord>;
  readonly hasBackdrop: boolean;
  readonly panelClass: readonly string[];
  readonly pinOnClick: boolean;
  /** The placements to try, in order. The first one that fits in the window is used. */
  readonly positions: readonly TooltipPosition[];
  readonly size: HtmlTooltipSize;
}

/**
 * Options that depend on the active mark. Returning null shows no tooltip for it. Runs again
 *  when a signal that it reads changes.
 */
export type HtmlTooltipConfigFunction<TMarkRecord> = (
  markRecord: TMarkRecord,
  state: ActiveMarkState
) => HtmlTooltipConfig<TMarkRecord> | null;
