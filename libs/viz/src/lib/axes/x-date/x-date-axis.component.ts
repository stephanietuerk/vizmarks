import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DateAxis } from '../date/date-axis';
import { XAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-x-date-axis]',
  template: '',
  styles: [
    `
      .vic-axis-x-date .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class XDateAxisComponent extends DateAxis<XAxisSide> {}
