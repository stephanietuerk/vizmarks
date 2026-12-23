import { safeAssign } from 'vizmarks-app-kit';
import { HtmlTooltipSizeOptions } from './tooltip-size-options';

export class HtmlTooltipSize implements HtmlTooltipSizeOptions {
  width: number | string | undefined;
  height: number | string | undefined;
  minWidth: number | string | undefined;
  minHeight: number | string | undefined;
  maxWidth: number | string | undefined;
  maxHeight: number | string | undefined;

  constructor(options: HtmlTooltipSizeOptions) {
    safeAssign(this, options);
  }
}
