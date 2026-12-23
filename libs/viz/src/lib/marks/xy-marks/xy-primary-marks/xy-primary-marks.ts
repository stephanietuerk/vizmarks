import { Directive, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { requireLayoutValue } from '../../../charts/chart/require-layout-value';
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
export abstract class VicXyPrimaryMarks<
  Datum,
  TPrimaryMarksConfig,
  TScales extends XyChartScales = XyChartScales,
>
  extends PrimaryMarks<Datum, TPrimaryMarksConfig>
  implements OnInit, XyMarks
{
  private currentScales: TScales | null = null;
  requiredScales: (keyof typeof XyContentScale)[] = [
    XyContentScale.x,
    XyContentScale.y,
  ];
  protected readonly chartScales = inject(XyChartScalesService);

  /** The chart's scales, with any that only this mark has. Throws if the chart has no scales yet. */
  get scales(): TScales {
    if (!this.currentScales) {
      throw new Error(
        'The scales of a mark were read before the chart had any. They exist once the chart has a size and the mark has a config.'
      );
    }
    return this.currentScales;
  }

  set scales(scales: TScales) {
    this.currentScales = scales;
  }

  /** Returns the chart's scales together with any scales that only this mark has. */
  protected abstract getMarkScales(scales: XyChartScales): TScales;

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
        const { currentScales } = this;
        if (
          currentScales &&
          this.requiredScales.every((scale) => currentScales[scale])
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
        this.scales = this.getMarkScales(scales);
        if (this.scalesFitConfig()) {
          this.drawMarks();
        }
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return this.scales.useTransition
      ? requireLayoutValue(
          this.layout.transitionDuration(),
          'transition duration'
        )
      : 0;
  }
}
