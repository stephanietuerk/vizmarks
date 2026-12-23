import { ElementRef, Injectable } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { InteractionOutput } from '../../../events/interaction-output';
import { HtmlTooltipConfig } from './html-tooltip-config';
import { HtmlTooltipCdkManagedPosition } from './position/tooltip-position';
import { HtmlTooltipSizeBuilder } from './size/tooltip-size-builder';

const DEFAULT = {
  _applyEventsDisabledClass: true,
  _hasBackdrop: false,
  _show: false,
};

@Injectable()
export class VicHtmlTooltipConfigBuilder {
  private _applyEventsDisabledClass: boolean;
  private sizeBuilder: HtmlTooltipSizeBuilder | undefined;
  private _panelClass: string | string[] | undefined;
  private _origin: ElementRef<Element> | undefined;
  private _hasBackdrop: boolean;
  private _position: HtmlTooltipCdkManagedPosition | undefined;
  private _show: boolean;

  constructor() {
    safeAssign(this, DEFAULT);
  }

  /**
   * OPTIONAL. If set to true, the tooltip will have the class 'events-disabled' that can be used to disable pointer events.
   * This is useful when the tooltip should not interfere with user interactions, such as when it is used for informational purposes only.
   *
   * Default is true, meaning the class will be applied.
   *
   * @param apply - Whether to apply the events-disabled class or not.
   */
  applyEventsDisabledClass(apply: boolean): this {
    this._applyEventsDisabledClass = apply;
    return this;
  }

  /**
   * OPTIONAL. Will create a Material CDK-provided backdrop if set to true. Clicking on the backdrop will dismiss the backdrop and emit an event.
   *
   * @param hasBackdrop - Whether to show a backdrop or not.
   */
  hasBackdrop(hasBackdrop: boolean): this {
    this._hasBackdrop = hasBackdrop;
    return this;
  }

  /**
   * OPTIONAL. Sets CSS classes to apply to the tooltip panel.
   *
   * @param panelClass - CSS class name(s) to apply to the tooltip panel.
   */
  panelClass(panelClass: string | string[]): this {
    this._panelClass = panelClass;
    return this;
  }

  /**
   * Sets the origin and position of the tooltip based on the output from a BaseInteractionOutput.
   *
   * @param origin - The origin element reference.
   * @param position - Optional position configuration. If not provided, the default position from the output will be used. Note that the output has several methods to return a position that can be used here.
   */
  positionFromOutput(
    // intentionally using InteractionOutput<unknown> to allow flexibility in the type of output
    output: InteractionOutput<unknown> | null | undefined,
    position?: HtmlTooltipCdkManagedPosition
  ): this {
    if (output) {
      this._origin = new ElementRef(output.origin);
      this._position = position || output.defaultPosition;
    }
    return this;
  }

  /**
   * Sets whether the tooltip should be shown or not.
   *
   * @param show - Whether to show the tooltip or not.
   */
  show(show: boolean): this {
    this._show = show;
    return this;
  }

  size(size: ((size: HtmlTooltipSizeBuilder) => void) | null): this {
    if (size === null) {
      this.sizeBuilder = undefined;
      return this;
    }
    this.sizeBuilder = new HtmlTooltipSizeBuilder();
    size(this.sizeBuilder);
    return this;
  }

  getConfig(): HtmlTooltipConfig {
    if (this._show && !this._position) {
      throw new Error('Position must be set using positionFromOutput');
    }
    const sizeBuilder = this.sizeBuilder ?? new HtmlTooltipSizeBuilder();
    return new HtmlTooltipConfig({
      hasBackdrop: this._hasBackdrop,
      panelClass: this.getPanelClasses(),
      origin: this._origin,
      position: this._position,
      show: this._show,
      size: sizeBuilder._build(),
    });
  }

  private getPanelClasses(): string[] {
    const userClasses = this._panelClass ? [this._panelClass].flat() : [];
    const panelClasses = ['vic-html-tooltip-overlay', ...userClasses].flat();
    if (this._applyEventsDisabledClass) {
      panelClasses.push('events-disabled');
    }
    return panelClasses;
  }
}
