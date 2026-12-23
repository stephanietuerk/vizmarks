import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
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
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';

interface Datum {
  x: number;
  y: number;
  radius: number;
  color: string;
}

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: DotsConfig<Datum>;
  xAxisConfig: VicXQuantitativeAxisConfig<number>;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
}

const data: Datum[] = [
  { x: 1, y: 6, radius: 4, color: 'teal' },
  { x: 2, y: 2, radius: 3, color: 'purple' },
  { x: 1, y: 1, radius: 4, color: 'purple' },
  { x: 4, y: 2, radius: 7, color: 'teal' },
  { x: 5, y: 2, radius: 6, color: 'teal' },
  { x: 6, y: 5, radius: 4, color: 'purple' },
];

@Component({
  selector: 'app-dots-scatterplot-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicDotsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
  ],
  templateUrl: './dots-scatterplot-example.component.html',
  styleUrl: './dots-scatterplot-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    VicChartConfigBuilder,
    VicDotsConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
  ],
})
export class DotsScatterplotExampleComponent implements OnInit {
  @Input() xAxisConfig: VicXQuantitativeAxisConfig<number>;
  @Input() yAxisConfig: VicYQuantitativeAxisConfig<number>;
  vm: ViewModel;
  margin: ElementSpacing = {
    top: 0,
    right: 0,
    bottom: 32,
    left: 30,
  };
  private chart = inject(VicChartConfigBuilder);
  private dots = inject(VicDotsConfigBuilder<Datum>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yQuantitativeAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);

  ngOnInit(): void {
    this.getViewModel();
  }

  getViewModel(): void {
    const chartConfig = this.chart
      .margin(this.margin)
      .maxHeight(160)
      .maxWidth(160)
      .scalingStrategy('responsive-width')
      .getConfig();

    let xAxisConfig: VicXQuantitativeAxisConfig<number>;
    let yAxisConfig: VicYQuantitativeAxisConfig<number>;
    if (this.xAxisConfig) {
      xAxisConfig = this.xAxisConfig;
    } else {
      xAxisConfig = this.xQuantitativeAxis
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();
    }
    if (this.yAxisConfig) {
      yAxisConfig = this.yAxisConfig;
    } else {
      yAxisConfig = this.yQuantitativeAxis
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();
    }

    const dataConfig = this.dots
      .data(data)
      .mixBlendMode('multiply')
      .xQuantitative((x) => x.valueAccessor((d) => d.x).domain([0, 7]))
      .yQuantitative((y) => y.valueAccessor((d) => d.y).domain([0, 7]))
      .fillCategorical((fill) =>
        fill.valueAccessor((d) => d.color).range(['teal', 'purple'])
      )
      .radiusQuantitative((radius) =>
        radius.valueAccessor((d) => d.radius).range([2, 7])
      )
      .getConfig();

    this.vm = {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
    };
  }
}
