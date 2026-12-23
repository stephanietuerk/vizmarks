import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  inject,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  MatButtonToggleChange,
  MatButtonToggleModule,
} from '@angular/material/button-toggle';
import {
  ChartConfig,
  ElementSpacing,
  EventAction,
  EventType,
  HoverMoveAction,
  HtmlTooltipConfig,
  LinesClickEmitTooltipDataPauseHoverMoveActions,
  LinesConfig,
  LinesHost,
  LinesHoverMoveDefaultStyles,
  LinesHoverMoveEmitTooltipData,
  LinesInteractionOutput,
  VicChartConfigBuilder,
  VicChartModule,
  VicColumnConfig,
  VicDataExport,
  VicDataExportConfig,
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
  VicImageDownloadService,
  VicJpegImageConfig,
  VicLinesConfigBuilder,
  VicLinesModule,
  VicXDateAxisConfig,
  VicXDateAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { MetroUnemploymentDatum } from 'apps/demo-app/src/app/core/models/data';
import { DataService } from 'apps/demo-app/src/app/core/services/data.service';
import { BehaviorSubject, filter, map, Observable, Subject } from 'rxjs';
import { HighlightLineForLabel } from './line-input-actions';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: LinesConfig<MetroUnemploymentDatum>;
  xAxisConfig: VicXDateAxisConfig;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
  labels: string[];
}
const includeFiles = ['line-input-actions.ts'];

@Component({
  selector: 'app-lines-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicLinesModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
    MatButtonToggleModule,
  ],
  templateUrl: './lines-example.component.html',
  styleUrls: ['./lines-example.component.scss'],
  providers: [
    VicChartConfigBuilder,
    VicLinesConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicXDateAxisConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
})
export class LinesExampleComponent implements OnInit {
  @ViewChild('imageNode') imageNode: ElementRef<HTMLElement>;
  vm$: Observable<ViewModel>;
  margin: ElementSpacing = {
    top: 36,
    right: 12,
    bottom: 36,
    left: 64,
  };
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig | null> =
    new BehaviorSubject<HtmlTooltipConfig | null>(null);
  tooltipConfig$ = this.tooltipConfig.asObservable();
  interactionOutput: BehaviorSubject<LinesInteractionOutput<MetroUnemploymentDatum> | null> =
    new BehaviorSubject<LinesInteractionOutput<MetroUnemploymentDatum> | null>(
      null
    );
  interactionOutput$ = this.interactionOutput.asObservable();
  chartInputEvent: Subject<string | null> = new Subject<string | null>();
  chartInputEvent$ = this.chartInputEvent.asObservable();
  removeTooltipEvent: Subject<void> = new Subject<void>();
  removeTooltipEvent$ = this.removeTooltipEvent.asObservable();
  highlightLineForLabelAction =
    new HighlightLineForLabel<MetroUnemploymentDatum>();
  hoverMoveActions: HoverMoveAction<LinesHost<MetroUnemploymentDatum>>[] = [
    new LinesHoverMoveDefaultStyles(),
    new LinesHoverMoveEmitTooltipData(),
  ];
  clickActions: EventAction<LinesHost<MetroUnemploymentDatum>>[] = [
    new LinesClickEmitTooltipDataPauseHoverMoveActions(),
  ];
  includeFiles = includeFiles;
  folderName = 'lines-example';
  tooltipEvent: BehaviorSubject<'hover' | 'click'> = new BehaviorSubject<
    'hover' | 'click'
  >('click');
  tooltipEvent$ = this.tooltipEvent.asObservable();
  private imageService = inject(VicImageDownloadService);
  private dataService = inject(DataService);
  public downloadService = inject(VicDataExport);
  private chart = inject(VicChartConfigBuilder);
  private lines = inject(VicLinesConfigBuilder<MetroUnemploymentDatum>);
  private xAxisDate = inject(VicXDateAxisConfigBuilder);
  private yAxisQuantitative = inject(VicYQuantitativeAxisConfigBuilder<number>);
  private tooltip = inject(VicHtmlTooltipConfigBuilder);

  ngOnInit(): void {
    this.vm$ = this.dataService.metroUnemploymentData$.pipe(
      filter((x) => !!x),
      map((x) => this.getViewModel(x))
    );
  }

  onEventToggleChange(change: MatButtonToggleChange): void {
    this.tooltipEvent.next(change.value);
  }

  getViewModel(data: MetroUnemploymentDatum[]): ViewModel {
    const chartConfig = this.chart.margin(this.margin).getConfig();
    const xAxisConfig = this.xAxisDate
      .ticks((ticks) => ticks.format('%Y'))
      .label((label) => label.position('middle').text('Year'))
      .getConfig();
    const yAxisConfig = this.yAxisQuantitative
      .label((label) =>
        label
          .text('Percent Unemployment (US Bureau of Labor Statistics)')
          .wrap((wrap) => wrap.width(180).lineHeight(1.2))
      )
      .ticks((ticks) => ticks.format('.0%'))
      .getConfig();
    const dataConfig = this.lines
      .data(data)
      .xDate((xDate) => xDate.valueAccessor((d) => d.date))
      .y((y) =>
        y
          .valueAccessor((d) => d.value / 100)
          .domainPaddingPixels(20)
          .formatSpecifier('.1%')
      )
      .stroke((stroke) =>
        stroke.color((color) => color.valueAccessor((d) => d.division))
      )
      .pointMarkers((markers) =>
        markers
          .radius(2)
          .growByOnHover(3)
          .display((d) => d.division.includes('Bethesda-Rockville'))
      )
      .areaFills((fills) =>
        fills.display((category) => category.includes('Bethesda-Rockville'))
      )
      .getConfig();

    const labels = [...new Set(data.map((x) => x.division))].slice(0, 9);

    return {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
      labels,
    };
  }

  updateTooltipForNewOutput(
    output: LinesInteractionOutput<MetroUnemploymentDatum> | null
  ): void {
    this.interactionOutput.next(output);
    this.updateTooltipConfig(output?.type);
  }

  updateTooltipConfig(eventType: EventType | undefined): void {
    const output = this.interactionOutput.getValue();
    const config = this.tooltip
      .size((size) => size.minWidth(340))
      .positionFromOutput(output)
      .hasBackdrop(eventType === EventType.Click)
      .show(!!output)
      .getConfig();
    this.tooltipConfig.next(config);
  }

  highlightLine(label: string | null): void {
    this.chartInputEvent.next(label);
  }

  onBackdropClick(): void {
    this.removeTooltipEvent.next();
    this.updateTooltipConfig(EventType.Hover);
  }

  async downloadImage(): Promise<void> {
    const imageConfig = new VicJpegImageConfig({
      containerNode: this.imageNode.nativeElement,
      fileName: 'testfile',
    });
    await this.imageService.downloadImage(imageConfig);
  }

  saveCsv(data: readonly MetroUnemploymentDatum[]): void {
    const lineMetadata = [
      {
        fileType: 'csv',
        numFiles: 1,
        typesOfCoolThings: 'many cool things, bruv',
      },
      {
        fileType: 'excel',
        numFiles: 3,
        typesOfCoolThings: 'so many dope things',
      },
    ];

    const dataConfig = new VicDataExportConfig({
      data: [...data],
      includeAllKeysAsDefault: true,
    });
    const lineMetadataConfig = new VicDataExportConfig({
      data: lineMetadata,
      flipped: true,
      flippedHeaderKey: 'fileType',
      marginBottom: 2,
      defaultColumnList: ['fileType', 'numFiles'],
      columns: [
        new VicColumnConfig({
          title: 'Types of Cool ThInGs',
          valueAccessor: (x) => x.typesOfCoolThings,
        }),
      ],
    });

    this.downloadService.saveCSV('lines-example', [
      lineMetadataConfig,
      dataConfig,
    ]);
  }
}
