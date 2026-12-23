import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DateAxis } from '../date/date-axis';
import { YAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-y-date-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-date .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class YDateAxisComponent extends DateAxis<YAxisSide> {}
