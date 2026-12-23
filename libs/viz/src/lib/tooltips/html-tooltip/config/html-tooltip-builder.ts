import { Injectable } from '@angular/core';
import { MarksInteraction } from '../../../interaction/marks-interaction';
import { HtmlTooltipAnchor, HtmlTooltipConfig } from './html-tooltip-config';
import { TooltipPosition } from './position/tooltip-position';
import { TooltipPositionBuilder } from './position/tooltip-position-builder';
import { HtmlTooltipSizeBuilder } from './size/tooltip-size-builder';

/** How far above its anchor a tooltip is, in screen pixels. */
const DEFAULT_Y_OFFSET = 2;

const DEFAULT_POSITIONS: readonly TooltipPosition[] = [
  new TooltipPositionBuilder().fromCenter().attachBottomCenter().getPosition(),
  new TooltipPositionBuilder().fromCenter().attachBottomLeft().getPosition(),
  new TooltipPositionBuilder().fromCenter().attachBottomRight().getPosition(),
];

/**
 * Builds the options of an `ng-template[vicHtmlTooltip]`.
 *
 * Must be added to a providers array in or above the component that consumes it if it is
 *  injected via the inject function.
 *
 * `TInteraction` is the type that a function given to `anchor` receives, for example,
 *  `BarsInteraction<Datum, string>`. It is only needed if the function reads the datum or the
 *  values.
 */
@Injectable()
export class VicHtmlTooltipConfigBuilder<
  // `inject` infers the constraint, and not the default, if no type is given.
  TInteraction extends MarksInteraction = MarksInteraction,
> {
  private _anchor: HtmlTooltipAnchor<TInteraction> = 'mark';
  private _hasBackdrop = true;
  private _offset: { x?: number; y?: number } | null = null;
  private _panelClass: string | string[] | null = null;
  private _pinOnClick = false;
  private _position: TooltipPosition | null = null;
  private sizeBuilder: HtmlTooltipSizeBuilder | null = null;

  /**
   * OPTIONAL. What the tooltip is attached to.
   *
   * @param anchor - 'mark' for the `anchor` of the interaction, for example, the center of a bar.
   *  'pointer' to follow the pointer; a pinned tooltip stays where the click was. A function to
   *  return a point for each interaction, in chart coordinates.
   * @default 'mark'
   */
  anchor(anchor: HtmlTooltipAnchor<TInteraction>): this {
    this._anchor = anchor;
    return this;
  }

  /**
   * OPTIONAL. Whether a tooltip that is pinned by a click has a backdrop, which covers the page
   *  and closes the tooltip when it is clicked. Without one, Escape closes the tooltip. A
   *  tooltip that is not pinned never has a backdrop.
   *
   * @default true
   */
  hasBackdrop(hasBackdrop: boolean): this {
    this._hasBackdrop = hasBackdrop;
    return this;
  }

  /**
   * OPTIONAL. Moves the tooltip away from its anchor, in screen pixels.
   *
   * @param offset - `x` moves it to the right, `y` moves it up. A `y` that is not given is 2,
   *  or 0 if `position` is used. Use `null` to unset the offset.
   */
  offset(offset: { x?: number; y?: number } | null): this {
    this._offset = offset;
    return this;
  }

  /**
   * OPTIONAL. Sets CSS classes on the tooltip's overlay panel, in addition to
   *  `vic-html-tooltip-overlay`.
   *
   * @param panelClass - One or more class names, or `null` to unset them.
   */
  panelClass(panelClass: string | string[] | null): this {
    this._panelClass = panelClass;
    return this;
  }

  /**
   * OPTIONAL. Whether a click on a datum keeps its tooltip open until the backdrop is clicked
   *  or Escape is pressed.
   *
   * @default false
   */
  pinOnClick(pinOnClick: boolean): this {
    this._pinOnClick = pinOnClick;
    return this;
  }

  /**
   * OPTIONAL. Uses one placement, also if the tooltip does not fit in the window there. By
   *  default the tooltip is above its anchor: centered if it fits, otherwise to one side.
   *
   * @param position - Made by `TooltipPositionBuilder`. The anchor is a point, so all `from...`
   *  methods of that builder are equivalent. Use `null` for the default placements.
   */
  position(position: TooltipPosition | null): this {
    this._position = position;
    return this;
  }

  /**
   * OPTIONAL. Sets the size of the tooltip. By default its content decides.
   *
   * @param size - A callback that sets sizes on a builder, or `null` to unset them.
   */
  size(size: ((size: HtmlTooltipSizeBuilder) => void) | null): this {
    if (size === null) {
      this.sizeBuilder = null;
      return this;
    }
    this.sizeBuilder = new HtmlTooltipSizeBuilder();
    size(this.sizeBuilder);
    return this;
  }

  /** Builds the configuration object. */
  getConfig(): HtmlTooltipConfig<TInteraction> {
    return {
      anchor: this._anchor,
      hasBackdrop: this._hasBackdrop,
      panelClass: [
        'vic-html-tooltip-overlay',
        ...[this._panelClass ?? []].flat(),
      ],
      pinOnClick: this._pinOnClick,
      positions: this.getPositions(),
      size: (this.sizeBuilder ?? new HtmlTooltipSizeBuilder())._build(),
    };
  }

  private getPositions(): TooltipPosition[] {
    const defaultY = this._position ? 0 : DEFAULT_Y_OFFSET;
    return new TooltipPositionBuilder().applyOffsets(
      this._position ? [this._position] : [...DEFAULT_POSITIONS],
      this._offset?.x ?? 0,
      -(this._offset?.y ?? defaultY)
    );
  }
}
