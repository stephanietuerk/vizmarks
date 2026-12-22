import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { ContinuousValue } from '../../core/types/values';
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
  Tick extends ContinuousValue = ContinuousValue,
> extends QuantitativeAxis<Tick, YAxisSide> {}
