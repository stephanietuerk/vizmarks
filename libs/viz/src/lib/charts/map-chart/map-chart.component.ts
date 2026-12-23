import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ChartInteractionService } from '../../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../../interaction/chart-pointer-listener';
import { ChartLayoutService } from '../chart/chart-layout.service';
import { ChartComponent } from '../chart/chart.component';
import { MapChartScalesService } from './map-chart-scales.service';

/**
 * A `Chart` component to be used with a `Geographies` `PrimaryMarks` component.
 *
 * This component adds a `MapChartScalesService` to the base `ChartComponent`, through which
 *  components projected into the chart set and read an attribute data scale and config.
 *
 * Components that may use these scales include the `Geographies` component
 *  and the `MapLegend` component.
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
  selector: 'vic-map-chart',
  templateUrl: '../chart/chart.component.html',
  styleUrls: ['../chart/chart.component.scss'],
  providers: [
    ChartLayoutService,
    MapChartScalesService,
    ChartInteractionService,
    chartPointerListenerProvider,
  ],
  host: {
    class: 'vic-map-chart',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule],
})
export class MapChartComponent extends ChartComponent {}
