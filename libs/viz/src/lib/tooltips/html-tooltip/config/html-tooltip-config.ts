import { ElementRef } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { Tooltip } from '../../config/tooltip';
import { HtmlTooltipOptions } from './html-tooltip-options';
import { HtmlTooltipCdkManagedPosition } from './position/tooltip-position';
import { HtmlTooltipSize } from './size/tooltip-size';

export class HtmlTooltipConfig extends Tooltip implements HtmlTooltipOptions {
  override type: 'html';
  applyEventsDisabledClass: boolean;
  hasBackdrop: boolean;
  origin: ElementRef<Element> | undefined;
  panelClass: string[];
  position: HtmlTooltipCdkManagedPosition | undefined;
  size: HtmlTooltipSize;

  constructor(options: HtmlTooltipOptions) {
    super();
    safeAssign(this, options);
  }
}
