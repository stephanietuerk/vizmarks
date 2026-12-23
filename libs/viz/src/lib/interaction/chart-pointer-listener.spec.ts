import { Component, Injectable, Type, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ChartComponent } from '../charts/chart/chart.component';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { MapChartComponent } from '../charts/map-chart/map-chart.component';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { ChartInteractionService } from './chart-interaction.service';
import {
  ChartPointerListener,
  ChartPointerReceiver,
  DefaultChartPointerListener,
  VIC_CHART_POINTER_LISTENER,
} from './chart-pointer-listener';

/** Has a view box of 800 by 400. In a container 200 pixels wide, a pixel is 4 of its units. */
const viewBoxConfig = new VicChartConfigBuilder()
  .scalingStrategy('viewbox')
  .aspectRatio(2)
  .getConfig();

/** Content of a chart that uses its interaction service. */
@Component({
  selector: '[vic-test-content]',
  template: `<svg:rect class="content" width="10" height="10" />`,
})
class ContentComponent {
  readonly interaction = inject(ChartInteractionService);
}

@Component({
  selector: 'vic-test-chart',
  template: `
    <div style="width: 200px">
      <vic-xy-chart [config]="config">
        <svg:g svg-elements vic-test-content />
      </vic-xy-chart>
    </div>
  `,
  imports: [ContentComponent, XyChartComponent],
})
class TestChartComponent {
  readonly config = viewBoxConfig;
}

@Injectable()
class ReplacementListener implements ChartPointerListener {
  receivers: ChartPointerReceiver[] = [];

  listen(_svg: SVGSVGElement, receiver: ChartPointerReceiver): () => void {
    this.receivers.push(receiver);
    return () => undefined;
  }
}

@Component({
  selector: 'vic-test-replaced',
  template: `<vic-test-chart />`,
  providers: [
    { provide: VIC_CHART_POINTER_LISTENER, useClass: ReplacementListener },
  ],
  imports: [TestChartComponent],
})
class ReplacedByParentComponent {}

function getInteraction(
  fixture: ComponentFixture<unknown>
): ChartInteractionService {
  return fixture.debugElement.query(By.directive(ContentComponent))
    .componentInstance.interaction;
}

function dispatch(
  target: Element,
  type: 'pointermove' | 'pointerleave' | 'click',
  svg: SVGSVGElement
): void {
  const { left, top } = svg.getBoundingClientRect();
  const init = { bubbles: true, clientX: left + 50, clientY: top + 25 };
  target.dispatchEvent(
    type === 'click' ? new MouseEvent(type, init) : new PointerEvent(type, init)
  );
}

describe('the pointer listener of a chart', () => {
  describe('by default', () => {
    let fixture: ComponentFixture<TestChartComponent>;
    let interaction: ChartInteractionService;
    let svg: SVGSVGElement;
    let content: SVGRectElement;

    beforeEach(() => {
      fixture = TestBed.createComponent(TestChartComponent);
      fixture.detectChanges();
      interaction = getInteraction(fixture);
      svg = fixture.nativeElement.querySelector('svg.vic-chart-svg');
      content = fixture.nativeElement.querySelector('.content');
    });

    it('reports a move with its target, in the units of the view box', () => {
      const pointerMoved = spyOn(interaction, 'pointerMoved').and.callThrough();
      dispatch(content, 'pointermove', svg);
      expect(pointerMoved).toHaveBeenCalledTimes(1);
      expect(pointerMoved.calls.mostRecent().args[1]).toBe(content);
      expect(interaction.pointer()?.x).toBeCloseTo(200, 1);
      expect(interaction.pointer()?.y).toBeCloseTo(100, 1);
    });

    it('reports that the pointer left', () => {
      dispatch(content, 'pointermove', svg);
      dispatch(svg, 'pointerleave', svg);
      expect(interaction.pointer()).toBeNull();
    });

    it('reports a click', () => {
      const clicked = spyOn(interaction, 'clicked').and.callThrough();
      dispatch(content, 'click', svg);
      expect(clicked).toHaveBeenCalledTimes(1);
      expect(clicked.calls.mostRecent().args[1]).toBe(content);
      expect(clicked.calls.mostRecent().args[0].x).toBeCloseTo(200, 1);
    });

    it('stops when the chart is destroyed', () => {
      const pointerMoved = spyOn(interaction, 'pointerMoved');
      const clicked = spyOn(interaction, 'clicked');
      fixture.destroy();
      dispatch(svg, 'pointermove', svg);
      dispatch(svg, 'click', svg);
      expect(pointerMoved).not.toHaveBeenCalled();
      expect(clicked).not.toHaveBeenCalled();
    });
  });

  describe('when another is provided', () => {
    function expectReplaced(
      fixture: ComponentFixture<unknown>,
      listener: ReplacementListener
    ): void {
      fixture.detectChanges();
      const interaction = getInteraction(fixture);
      expect(listener.receivers).toEqual([interaction]);
      const pointerMoved = spyOn(interaction, 'pointerMoved');
      const svg = fixture.nativeElement.querySelector('svg.vic-chart-svg');
      dispatch(svg, 'pointermove', svg);
      expect(pointerMoved).not.toHaveBeenCalled();
    }

    it('uses one provided by a component above the chart', () => {
      const fixture = TestBed.createComponent(ReplacedByParentComponent);
      expectReplaced(
        fixture,
        fixture.debugElement.injector.get(
          VIC_CHART_POINTER_LISTENER
        ) as ReplacementListener
      );
    });

    it('uses one provided for the whole app', () => {
      const listener = new ReplacementListener();
      TestBed.configureTestingModule({
        providers: [
          { provide: VIC_CHART_POINTER_LISTENER, useValue: listener },
        ],
      });
      expectReplaced(TestBed.createComponent(TestChartComponent), listener);
    });
  });

  const charts: [string, Type<ChartComponent>][] = [
    ['ChartComponent', ChartComponent],
    ['XyChartComponent', XyChartComponent],
    ['MapChartComponent', MapChartComponent],
  ];
  charts.forEach(([name, chart]) => {
    it(`is provided by ${name}, with an interaction service for each chart`, () => {
      const [a, b] = [0, 1].map(
        () => TestBed.createComponent(chart).debugElement.injector
      );
      expect(a.get(ChartInteractionService)).not.toBe(
        b.get(ChartInteractionService)
      );
      expect(a.get(VIC_CHART_POINTER_LISTENER)).toBeInstanceOf(
        DefaultChartPointerListener
      );
    });
  });
});
