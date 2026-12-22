import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { ContinuousValue } from '../../core/types/values';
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
  Tick extends ContinuousValue = ContinuousValue,
> extends QuantitativeAxis<Tick, XAxisSide> {}
