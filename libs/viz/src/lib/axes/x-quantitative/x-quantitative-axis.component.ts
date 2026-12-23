import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { QuantitativeAxis } from '../quantitative/quantitative-axis';
import { XAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-x-quantitative-axis]',
  template: '',
  styles: [
    `
      .vic-axis-x-quantitative .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class XQuantitativeAxisComponent<
  Tick extends number = number,
> extends QuantitativeAxis<Tick, XAxisSide> {}
