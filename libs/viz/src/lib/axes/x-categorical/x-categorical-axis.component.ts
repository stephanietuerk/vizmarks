import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DataValue } from '../../core/types/values';
import { CategoricalAxis } from '../categorical/categorical-axis';
import { XAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-x-categorical-axis]',
  template: '',
  styles: [
    `
      .vic-axis-x-categorical .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class XCategoricalAxisComponent<
  Tick extends DataValue = DataValue,
> extends CategoricalAxis<Tick, XAxisSide> {}
