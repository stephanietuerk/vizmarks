import { DestroyRef, Directive, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { requireLayoutValue } from '../../../charts/chart/require-layout-value';
import {
  MapChartAttributeProperties,
  MapChartScalesReader,
  MapChartScalesService,
} from '../../../charts/map-chart/map-chart-scales.service';
import { ResolvedAttributeDimension } from '../../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';
import { AuxMarks } from '../../aux-marks/aux-marks';
import { MarksConfig } from '../../config/marks-config';

@Directive()
export abstract class VicMapAuxMarks<Datum, TMarksConfig extends MarksConfig>
  extends AuxMarks<Datum, TMarksConfig>
  implements OnInit
{
  attributeDataConfig: ResolvedAttributeDimension;
  attributeDataScale: MapChartAttributeProperties['scale'];
  readonly chartScales: MapChartScalesReader = inject(MapChartScalesService);
  destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.subscribeToAttributeDataProperties();
  }

  subscribeToAttributeDataProperties(): void {
    this.chartScales.attributeProperties$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ config, scale }) => {
        if (!config || !scale) {
          return;
        }
        this.attributeDataConfig = config;
        this.attributeDataScale = scale;
        this.drawMarks();
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return requireLayoutValue(
      this.layout.transitionDuration(),
      'transition duration'
    );
  }
}
