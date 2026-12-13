import {
  DestroyRef,
  Directive,
  InjectionToken,
  Input,
  OnChanges,
  inject,
} from '@angular/core';
import { Ranges } from '../../charts';
import { Marks } from '../marks';

export const VIC_PRIMARY_MARKS = new InjectionToken<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  PrimaryMarks<unknown, any>
>('PrimaryMarks');

@Directive()
export abstract class PrimaryMarks<
  // Subclasses pass the type of their data, though nothing in this class reads it.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  Datum,
  TPrimaryMarksConfig,
>
  extends Marks
  implements Marks, OnChanges
{
  @Input() config: TPrimaryMarksConfig;
  ranges: Ranges;
  destroyRef = inject(DestroyRef);

  /**
   * This method creates scales and sets them on the chart's scales service. Any methods that require ranges
   * to create the scales should be called from this method. Methods called from here should not
   * require scales.
   *
   * This method is called on init, after config-based properties are set, and also on
   * resize/when ranges change.
   */
  abstract setChartScalesFromRanges(useTransition: boolean): void;

  initFromConfig(): void {
    this.setChartScalesFromRanges(true);
  }
}
