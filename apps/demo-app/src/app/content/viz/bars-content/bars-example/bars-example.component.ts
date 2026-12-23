import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import {
  BarsConfig,
  BarsHost,
  BarsHoverMoveEmitTooltipData,
  BarsInteractionOutput,
  ChartConfig,
  ElementSpacing,
  HoverMoveAction,
  HtmlTooltipConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
  VicXCategoricalAxisConfig,
  VicXCategoricalAxisConfigBuilder,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYCategoricalAxisConfig,
  VicYCategoricalAxisConfigBuilder,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { MetroUnemploymentDatum } from 'apps/demo-app/src/app/core/models/data';
import { DataService } from 'apps/demo-app/src/app/core/services/data.service';
import { format } from 'd3';
import { BehaviorSubject, combineLatest, filter, map, Observable } from 'rxjs';

/** The axes that match the orientation of the bars. */
type BarsAxes =
  | {
      orientation: 'horizontal';
      x: VicXQuantitativeAxisConfig<number>;
      y: VicYCategoricalAxisConfig<string>;
    }
  | {
      orientation: 'vertical';
      x: VicXCategoricalAxisConfig<string>;
      y: VicYQuantitativeAxisConfig<number>;
    };

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: BarsConfig<MetroUnemploymentDatum, string>;
  axes: BarsAxes;
}

enum Orientation {
  vertical = 'vertical',
  horizontal = 'horizontal',
}

interface LayoutProperties {
  orientation: Orientation;
  margin: ElementSpacing;
}
@Component({
  selector: 'app-bars-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicBarsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
    MatButtonModule,
    MatButtonToggleModule,
  ],
  providers: [
    VicChartConfigBuilder,
    VicBarsConfigBuilder,
    VicXCategoricalAxisConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYCategoricalAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
  templateUrl: './bars-example.component.html',
  styleUrls: ['./bars-example.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
})
export class BarsExampleComponent implements OnInit {
  vm$: Observable<ViewModel>;
  folderName = 'bars-example';
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig> =
    new BehaviorSubject<HtmlTooltipConfig>(null);
  tooltipConfig$ = this.tooltipConfig.asObservable();
  interactionOutput: BehaviorSubject<
    BarsInteractionOutput<MetroUnemploymentDatum>
  > = new BehaviorSubject<BarsInteractionOutput<MetroUnemploymentDatum>>(null);
  interactionOutput$ = this.interactionOutput.asObservable();
  hoverMoveActions: HoverMoveAction<
    BarsHost<MetroUnemploymentDatum, string>,
    BarsInteractionOutput<MetroUnemploymentDatum>
  >[] = [new BarsHoverMoveEmitTooltipData()];
  layoutProperties: BehaviorSubject<LayoutProperties> =
    new BehaviorSubject<LayoutProperties>({
      orientation: Orientation.horizontal,
      margin: {
        top: 36,
        right: 0,
        bottom: 32,
        left: 300,
      },
    });
  layoutProperties$ = this.layoutProperties.asObservable();
  private dataService = inject(DataService);
  private bars = inject(VicBarsConfigBuilder<MetroUnemploymentDatum, string>);
  private chart = inject(VicChartConfigBuilder);
  private xCategoricalAxis = inject(VicXCategoricalAxisConfigBuilder<string>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yCategoricalAxis = inject(VicYCategoricalAxisConfigBuilder<string>);
  private yQuantitativeAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);
  private tooltip = inject(VicHtmlTooltipConfigBuilder);

  ngOnInit(): void {
    const data$ = this.dataService.metroUnemploymentData$.pipe(
      filter((x) => !!x)
    );

    this.vm$ = combineLatest([data$, this.layoutProperties$]).pipe(
      map(([data, layoutProperties]) =>
        this.getViewModel(data, layoutProperties)
      )
    );
  }

  getViewModel(
    data: MetroUnemploymentDatum[],
    layout: LayoutProperties
  ): ViewModel {
    const filteredData = data.filter(
      (d) => d.date.getFullYear() === 2008 && d.date.getMonth() === 3
    );

    const chartConfig = this.chart
      .margin(layout.margin)
      .maxWidth(layout.orientation === 'horizontal' ? 800 : 960)
      .maxHeight(layout.orientation === 'horizontal' ? 800 : 500)
      .scalingStrategy('responsive-width')
      .getConfig();

    const axes: BarsAxes =
      layout.orientation === Orientation.horizontal
        ? {
            orientation: 'horizontal',
            x: this.xQuantitativeAxis
              .side('top')
              .ticks((ticks) => ticks.format('.0f'))
              .getConfig(),
            y: this.yCategoricalAxis
              .ticks((ticks) => ticks.marksDisplay(false))
              .getConfig(),
          }
        : {
            orientation: 'vertical',
            x: this.xCategoricalAxis
              .ticks((ticks) => ticks.marksDisplay(false).rotate(30))
              .getConfig(),
            y: this.yQuantitativeAxis
              .ticks((ticks) => ticks.format('.0f'))
              .getConfig(),
          };

    const dataConfig = this.bars
      .data(filteredData)
      .horizontal(
        layout.orientation === Orientation.horizontal
          ? (bars) =>
              bars
                .x((dimension) =>
                  dimension
                    .valueAccessor((d) => d.value)
                    .formatFunction((d) => this.getQuantitativeValueFormat(d))
                    .domainPaddingPixels()
                )
                .y((dimension) => dimension.valueAccessor((d) => d.division))
          : null
      )
      .vertical(
        layout.orientation === Orientation.vertical
          ? (bars) =>
              bars
                .x((dimension) => dimension.valueAccessor((d) => d.division))
                .y((dimension) =>
                  dimension
                    .valueAccessor((d) => d.value)
                    .formatFunction((d) => this.getQuantitativeValueFormat(d))
                    .domainPaddingPixels()
                )
          : null
      )
      .color((dimension) => dimension.range(['royalblue']))
      .backgrounds((backgrounds) => backgrounds.color('papayawhip'))
      .labels((labels) => labels.display(true))
      .getConfig();

    return {
      chartConfig,
      dataConfig,
      axes,
    };
  }

  getQuantitativeValueFormat(d: MetroUnemploymentDatum): string {
    const label =
      d.value === undefined || d.value === null
        ? 'N/A'
        : format('.1f')(d.value);
    return d.value > 8 ? `${label}*` : label;
  }

  updateTooltipForNewOutput(
    output: BarsInteractionOutput<MetroUnemploymentDatum> | null
  ): void {
    this.interactionOutput.next(output);
    this.updateTooltipConfig(output);
  }

  updateTooltipConfig(
    output: BarsInteractionOutput<MetroUnemploymentDatum> | null
  ): void {
    const config = this.tooltip
      .positionFromOutput(output)
      .show(!!output)
      .getConfig();
    this.tooltipConfig.next(config);
  }

  updateOrientation(value: Orientation): void {
    this.layoutProperties.next({
      orientation: value,
      margin: {
        top: 36,
        right: 0,
        bottom: value === Orientation.horizontal ? 32 : 200,
        left: value === Orientation.horizontal ? 300 : 160,
      },
    });
  }
}
