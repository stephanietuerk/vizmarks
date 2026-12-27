import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { DataValue } from '../../core/types/values';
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
 * For small multiples, bind one marks config that has a `multiples` dimension in several
 *  charts, and give each chart the value whose datums it draws with `[multiple]`.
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
export class XyChartComponent extends ChartComponent implements OnChanges {
  /**
   * The value of a `multiples` dimension whose datums this chart draws, for one chart of a set
   *  of small multiples. Marks whose config has a `multiples` dimension draw the datums whose
   *  `multiples` value equals it; marks whose config has none draw all of their data.
   *
   * Leave it undefined for a chart that is not one of a set. A chart that leaves it undefined
   *  draws nothing of a config with a `multiples` dimension, and a chart whose value is not in
   *  the `multiples` domain draws no datums of it; both log a message in development mode.
   */
  readonly multiple = input<DataValue | undefined>(undefined);

  private readonly scales = inject(XyChartScalesService);

  override ngOnChanges(changes: SimpleChanges): void {
    super.ngOnChanges(changes);
    if (changes['multiple']) {
      // In ngOnChanges, not an effect, so that marks have the value before their first draw.
      this.scales.setMultiple(this.multiple());
    }
  }
}
