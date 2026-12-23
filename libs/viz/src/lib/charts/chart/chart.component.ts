import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ViewChild,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgOnChangesUtilities } from 'vizmarks-app-kit';
import { ElementSpacing } from '../../core/types/layout';
import { ChartInteractionService } from '../../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../../interaction/chart-pointer-listener';
import { ChartLayoutService } from './chart-layout.service';
import { ScalingStrategy, VicChartConfigBuilder } from './config/chart-builder';
import { ChartConfig } from './config/chart-config';

export interface ChartResizing {
  width: boolean;
  height: boolean;
  useViewbox: boolean;
}

export interface ReactiveConfig {
  margin: ElementSpacing;
  height: number;
  width: number;
  scalingStrategy: ScalingStrategy;
}

/**
 * A base component that can be extended to create specific types of `Chart` components,
 *  each of which can serve as a wrapper component for one `PrimaryMarks` component and any
 *  other content that is projected into its content projection slots.
 *
 * <p class="comment-slots">Content projection slots</p>
 *
 * `html-elements-before`: Elements that will be projected before the chart's scaled div
 *  and scaled svg element in the DOM. USeful for adding elements that require access to chart scales.
 *
 * `svg-defs`: Used to create any required defs for the chart's svg element. For example, patterns or gradients.
 *
 * `svg-elements`: Used for all elements that should be children of the chart's scaled svg element.
 *
 * `html-elements-after`: Elements that will be projected after the chart's scaled div
 *  and scaled svg element in the DOM. USeful for adding elements that require access to chart scales.
 */
@Component({
  selector: 'vic-chart',
  templateUrl: './chart.component.html',
  styleUrls: ['./chart.component.scss'],
  providers: [
    ChartLayoutService,
    ChartInteractionService,
    chartPointerListenerProvider,
  ],
  host: {
    class: 'vic-chart',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule],
})
export class ChartComponent implements OnInit, OnChanges {
  @Input() config: ChartConfig = new VicChartConfigBuilder().getConfig();
  @ViewChild('div', { static: true }) divRef: ElementRef<HTMLDivElement>;
  @ViewChild('svg', { static: true }) svgRef: ElementRef<SVGSVGElement>;

  protected readonly layout = inject(ChartLayoutService);

  ngOnChanges(changes: SimpleChanges): void {
    if (NgOnChangesUtilities.inputObjectChanged(changes, 'config')) {
      this.layout.setConfig(this.config);
    }
  }

  ngOnInit(): void {
    this.layout.connectElements(
      this.divRef.nativeElement,
      this.svgRef.nativeElement
    );
  }
}
