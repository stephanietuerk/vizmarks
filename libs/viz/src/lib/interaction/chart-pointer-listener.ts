import {
  FactoryProvider,
  Injectable,
  InjectionToken,
  inject,
} from '@angular/core';
import { pointer } from 'd3';
import { ChartPoint } from './marks-interaction';

/** The methods of `ChartInteractionService` that a pointer listener calls. */
export interface ChartPointerReceiver {
  clicked(point: ChartPoint, target: Element | null): void;
  pointerLeft(): void;
  pointerMoved(point: ChartPoint, target: Element | null): void;
}

/** Listens for the pointer on a chart and tells the chart's interaction service about it. */
export interface ChartPointerListener {
  /**
   * Starts listening. Points passed to the receiver must be in chart coordinates; D3's
   *  `pointer(event, svg)` converts an event's position to them.
   *
   * One listener can serve several charts, so an implementation should keep what belongs to
   *  a chart inside this method.
   *
   * @returns A function that stops listening.
   */
  listen(svg: SVGSVGElement, receiver: ChartPointerReceiver): () => void;
}

/**
 * The listener that charts use for pointer events. Provide it in or above the component that
 *  contains the chart to replace `DefaultChartPointerListener`.
 */
export const VIC_CHART_POINTER_LISTENER =
  new InjectionToken<ChartPointerListener>('VIC_CHART_POINTER_LISTENER');

/** Listens to `pointermove`, `pointerleave` and `click` on the chart's SVG element. */
@Injectable()
export class DefaultChartPointerListener implements ChartPointerListener {
  listen(svg: SVGSVGElement, receiver: ChartPointerReceiver): () => void {
    const onMove = (event: PointerEvent) =>
      receiver.pointerMoved(getChartPoint(event, svg), getTarget(event));
    const onLeave = () => receiver.pointerLeft();
    const onClick = (event: MouseEvent) =>
      receiver.clicked(getChartPoint(event, svg), getTarget(event));

    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerleave', onLeave);
    svg.addEventListener('click', onClick);

    return () => {
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerleave', onLeave);
      svg.removeEventListener('click', onClick);
    };
  }
}

/**
 * Provides the pointer listener of a chart component: the one provided above the chart if
 *  there is one, otherwise the default. A plain `useClass` provider on the chart would hide
 *  the one above it.
 */
export const chartPointerListenerProvider: FactoryProvider = {
  provide: VIC_CHART_POINTER_LISTENER,
  useFactory: (): ChartPointerListener =>
    inject(VIC_CHART_POINTER_LISTENER, { optional: true, skipSelf: true }) ??
    new DefaultChartPointerListener(),
};

function getChartPoint(event: MouseEvent, svg: SVGSVGElement): ChartPoint {
  const [x, y] = pointer(event, svg);
  return { x, y };
}

function getTarget(event: Event): Element | null {
  return event.target instanceof Element ? event.target : null;
}
