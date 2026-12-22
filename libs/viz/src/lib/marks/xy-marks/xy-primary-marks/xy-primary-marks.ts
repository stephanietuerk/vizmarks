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

  /**
   * Whether the chart's scales could have been made from this mark's config. If not, the mark
   *  skips the draw.
   *
   * This happens when two primary marks share a chart and both configs change: the first mark
   *  updates the scales before the second has its new config. The second mark draws once it has
   *  set scales from that config.
   */
  protected abstract scalesFitConfig(): boolean;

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
        this.scales.kinds = scales.kinds;
        this.scales.useTransition = scales.useTransition;
        if (this.scalesFitConfig()) {
          this.drawMarks();
        }
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return this.scales.useTransition ? this.layout.transitionDuration() : 0;
  }
}
