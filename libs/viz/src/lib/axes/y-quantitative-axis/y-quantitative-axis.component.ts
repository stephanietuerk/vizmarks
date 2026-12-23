import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { QuantitativeAxis } from '../quantitative/quantitative-axis';
import { YAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-y-quantitative-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-quantitative .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class YQuantitativeAxisComponent<
  Tick extends number = number,
> extends QuantitativeAxis<Tick, YAxisSide> {}
