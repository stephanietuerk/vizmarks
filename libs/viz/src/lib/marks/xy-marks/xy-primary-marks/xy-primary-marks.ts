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

  /** The chart's scales, with any that only this component has. Throws if the chart has no scales yet. */
  get scales(): TScales {
    if (!this.currentScales) {
      throw new Error(
        'The scales of a marks component were read before the chart had any. They exist once the chart has a size and the marks component has a config.'
      );
    }
    return this.currentScales;
  }

  set scales(scales: TScales) {
    this.currentScales = scales;
  }

  /** Returns the chart's scales together with any scales that only this component has. */
  protected abstract getMarksScales(scales: XyChartScales): TScales;

  /**
   * Whether the chart's scales could have been made from this component's config. If not,
   *  the component skips the draw.
   *
   * This happens when two primary marks components share a chart and both configs change: the
   *  first component updates the scales before the second has its new config. The second
   *  component draws once it has set scales from that config.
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
        this.scales = this.getMarksScales(scales);
        if (this.scalesFitConfig()) {
          this.drawMarks();
        }
        this.changeDetectorRef.markForCheck();
      });
  }

  /**
   * Draws the chart's marks again whenever the chart's `[multiple]` changes, once the component
   *  has ranges. Called in the constructor of marks that draw the datums of one chart.
   */
  protected redrawWhenChartMultipleChanges(): void {
    this.chartScales.multipleChanged$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.ranges && this.config) {
          this.initFromConfig();
        }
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
