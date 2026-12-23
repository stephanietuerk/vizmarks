import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import {
  ChartConfig,
  DotsConfig,
  ElementSpacing,
  VicChartConfigBuilder,
  VicChartModule,
  VicDotsConfigBuilder,
  VicDotsModule,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYCategoricalAxisConfig,
  VicYCategoricalAxisConfigBuilder,
} from 'vizmarks';
import {
  LocationCategoryDatum,
  statesElectionData,
} from '../../data/location-category-data';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: DotsConfig<LocationCategoryDatum>;
  xAxisConfig: VicXQuantitativeAxisConfig<number>;
  yAxisConfig: VicYCategoricalAxisConfig<number>;
}

@Component({
  selector: 'app-dots-categorical-quant-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicDotsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
  ],
  templateUrl: './dots-categorical-quant-example.component.html',
  styleUrl: './dots-categorical-quant-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    VicChartConfigBuilder,
    VicDotsConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYCategoricalAxisConfigBuilder,
  ],
})
export class DotsCategoricalQuantExampleComponent implements OnInit {
  vm: ViewModel;
  margin: ElementSpacing = {
    top: 0,
    right: 0,
    bottom: 40,
    left: 80,
  };
  private chart = inject(VicChartConfigBuilder);
  private dots = inject(VicDotsConfigBuilder<LocationCategoryDatum>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yCategoricalAxis = inject(VicYCategoricalAxisConfigBuilder<number>);

  ngOnInit(): void {
    this.getViewModel();
  }

  getViewModel(): void {
    const chartConfig = this.chart
      .margin(this.margin)
      .maxHeight(160)
      .maxWidth(400)
      .scalingStrategy('responsive-width')
      .getConfig();

    const xAxisConfig = this.xQuantitativeAxis
      .ticks((ticks) => ticks.format('.0%').marksDisplay(false).count(5))
      .baseline((baseline) => baseline.display(false))
      .getConfig();
    const yAxisConfig = this.yCategoricalAxis
      .ticks((ticks) => ticks.marksDisplay(false))
      .baseline((baseline) => baseline.display(false))
      .getConfig();

    const dataConfig = this.dots
      .data(statesElectionData)
      .opacity(0.8)
      .xQuantitative((x) =>
        x
          .valueAccessor((d) => d.value)
          .domain([0.42, 0.52])
          .includeZeroInDomain(false)
      )
      .yCategorical((y) => y.valueAccessor((d) => d.location))
      .fillCategorical((fill) =>
        fill.valueAccessor((d) => d.category).range(['royalblue', 'red'])
      )
      .radius(5)
      .getConfig();

    this.vm = {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
    };
  }
}
