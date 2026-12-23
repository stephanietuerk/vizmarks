import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import {
  ChartConfig,
  DotsConfig,
  DotsHost,
  DotsHoverMoveDefaultStyles,
  DotsHoverMoveEmitTooltipData,
  DotsInteractionOutput,
  HoverMoveAction,
  HtmlTooltipConfig,
  VicChartConfigBuilder,
  VicChartModule,
  VicDotsConfigBuilder,
  VicDotsModule,
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { WeatherDatum } from 'apps/demo-app/src/app/core/models/data';
import { DataService } from 'apps/demo-app/src/app/core/services/data.service';
import { BehaviorSubject, map, Observable } from 'rxjs';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: DotsConfig<WeatherDatum>;
  xAxisConfig: VicXQuantitativeAxisConfig<number>;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
}

@Component({
  selector: 'app-dots-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicDotsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
  ],
  providers: [
    VicChartConfigBuilder,
    VicDotsConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
  templateUrl: './dots-example.component.html',
  styleUrl: './dots-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class DotsExampleComponent implements OnInit {
  vm$: Observable<ViewModel>;
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig | null> =
    new BehaviorSubject<HtmlTooltipConfig | null>(null);
  tooltipConfig$ = this.tooltipConfig.asObservable();
  interactionOutput: BehaviorSubject<DotsInteractionOutput<WeatherDatum> | null> =
    new BehaviorSubject<DotsInteractionOutput<WeatherDatum> | null>(null);
  interactionOutput$ = this.interactionOutput.asObservable();
  hoverActions: HoverMoveAction<DotsHost<WeatherDatum>>[] = [
    new DotsHoverMoveDefaultStyles(),
    new DotsHoverMoveEmitTooltipData(),
  ];
  private dataService = inject(DataService);
  private chart = inject(VicChartConfigBuilder);
  private dots = inject(VicDotsConfigBuilder<WeatherDatum>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yQuantitativeAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);
  private tooltip = inject(VicHtmlTooltipConfigBuilder);

  ngOnInit(): void {
    this.vm$ = this.dataService.weatherData$.pipe(
      map((data) => this.getViewModel(data))
    );
  }

  getViewModel(data: WeatherDatum[]): ViewModel {
    const chartConfig = this.chart
      .margin({
        top: 36,
        right: 0,
        bottom: 32,
        left: 60,
      })
      .getConfig();

    const xAxisConfig = this.xQuantitativeAxis
      .ticks((ticks) => ticks.format('.1f'))
      .getConfig();
    const yAxisConfig = this.yQuantitativeAxis
      .ticks((ticks) => ticks.format('.1f'))
      .baseline((baseline) => baseline.zeroBaseline({ dasharray: 'none' }))
      .getConfig();

    const dataConfig = this.dots
      .data(data.filter((x) => x.date.getFullYear() === 2012))
      .fillCategorical((fillCategorical) =>
        fillCategorical
          .valueAccessor((d) => d.location)
          .range(['#2cafb0', '#a560cc'])
      )
      .radiusQuantitative((radiusQuantitative) =>
        radiusQuantitative.valueAccessor((d) => d.wind).range([2, 8])
      )
      .xQuantitative((xQuantitative) =>
        xQuantitative.valueAccessor((d) => d.tempMax)
      )
      .yQuantitative((yQuantitative) =>
        yQuantitative.valueAccessor((d) => d.precipitation)
      )
      .getConfig();

    return {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
    };
  }

  updateTooltipForNewOutput(
    output: DotsInteractionOutput<WeatherDatum> | null
  ): void {
    this.interactionOutput.next(output);
    this.updateTooltipConfig(output);
  }

  updateTooltipConfig(
    output: DotsInteractionOutput<WeatherDatum> | null
  ): void {
    const config = this.tooltip
      .positionFromOutput(output)
      .show(!!output)
      .getConfig();
    this.tooltipConfig.next(config);
  }
}
