import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DataValue } from '../../core/types/values';
import { CategoricalAxis } from '../categorical/categorical-axis';
import { YAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-y-categorical-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-categorical .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class YCategoricalAxisComponent<
  Tick extends DataValue = DataValue,
> extends CategoricalAxis<Tick, YAxisSide> {}
