import { Directive, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import {
  XyChartScales,
  XyChartScalesService,
  XyContentScale,
} from '../../../charts/xy-chart/xy-chart-scales.service';
import { PrimaryMarks } from '../../primary-marks/primary-marks';
import { XyMarks } from '../xy-marks';

/**
 * @internal
 */
@Directive()
export abstract class VicXyPrimaryMarks<Datum, TPrimaryMarksConfig>
  extends PrimaryMarks<Datum, TPrimaryMarksConfig>
  implements OnInit, XyMarks
{
  scales: XyChartScales;
  requiredScales: (keyof typeof XyContentScale)[] = [
    XyContentScale.x,
    XyContentScale.y,
  ];
  protected readonly chartScales = inject(XyChartScalesService);

  ngOnInit(): void {
    this.subscribeToRanges();
    this.subscribeToScales();
  }

  subscribeToRanges(): void {
    this.layout.ranges$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        filter((ranges) => !!ranges)
      )
      .subscribe((ranges) => {
        this.ranges = ranges;
        if (
          this.scales &&
          this.requiredScales.every((scale) => this.scales[scale])
        ) {
          this.setChartScalesFromRanges(false);
        } else {
          this.initFromConfig();
        }
      });
  }

  subscribeToScales(): void {
    this.chartScales.scales$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        filter((scales) => !!scales)
      )
      .subscribe((scales): void => {
        this.scales.x = scales.x;
        this.scales.y = scales.y;
        this.scales.useTransition = scales.useTransition;
        this.drawMarks();
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return this.scales.useTransition ? this.layout.transitionDuration() : 0;
  }
}
