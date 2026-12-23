import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ChartInteractionService } from '../../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../../interaction/chart-pointer-listener';
import { ChartLayoutService } from '../chart/chart-layout.service';
import { ChartComponent } from '../chart/chart.component';
import { XyChartScalesService } from './xy-chart-scales.service';

/**
 * A `Chart` component to be used with `PrimaryMarks` components that have X and Y axes, such as `Bars` and `Lines`.
 *
 * This component adds an `XyChartScalesService` to the base `ChartComponent`, through which
 *  components projected into the chart set and read its x and y scales.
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
  selector: 'vic-xy-chart',
  templateUrl: '../chart/chart.component.html',
  styleUrls: ['../chart/chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ChartLayoutService,
    XyChartScalesService,
    ChartInteractionService,
    chartPointerListenerProvider,
  ],
  host: {
    class: 'vic-xy-chart',
  },
  imports: [CommonModule],
})
export class XyChartComponent extends ChartComponent {}
