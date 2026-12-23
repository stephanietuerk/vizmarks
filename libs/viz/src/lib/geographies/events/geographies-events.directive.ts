import { Directive, EventEmitter, inject, Input, Output } from '@angular/core';
import { select } from 'd3';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { filter, map, Observable } from 'rxjs';
import {
  DEFAULT_TOOLTIP_Y_OFFSET,
  EventAction,
  EventsDirective,
  EventType,
  HoverMoveAction,
  InputEventAction,
  MarksHost,
  UnlistenFunction,
} from '../../events';
import { TooltipPosition } from '../../tooltips';
import { ResolvedGeographiesLayer } from '../config/geographies-config';
import { GeographiesFeature } from '../geographies-feature';
import { GEOGRAPHIES, GeographiesComponent } from '../geographies.component';
import { GeographiesInteractionOutput } from './geographies-interaction-output';
import { GeographiesTooltipPositioner } from './geographies-tooltip-positioner';

export type GeographiesHost<
  Datum,
  TGeographiesComponent extends GeographiesComponent<Datum> =
    GeographiesComponent<Datum>,
> = MarksHost<GeographiesInteractionOutput<Datum>, TGeographiesComponent>;

@Directive({
  selector: '[vicGeographiesEvents]',
})
export class GeographiesEventsDirective<
  Datum,
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
  TComponent extends GeographiesComponent<Datum, TProperties, TGeometry> =
    GeographiesComponent<Datum, TProperties, TGeometry>,
> extends EventsDirective<GeographiesHost<Datum>> {
  @Input()
  hoverActions:
    | EventAction<GeographiesHost<Datum>, GeographiesInteractionOutput<Datum>>[]
    | null;
  @Input()
  hoverMoveActions:
    | HoverMoveAction<
        GeographiesHost<Datum>,
        GeographiesInteractionOutput<Datum>
      >[]
    | null;
  @Input()
  clickActions:
    | EventAction<GeographiesHost<Datum>, GeographiesInteractionOutput<Datum>>[]
    | null;
  @Input()
  inputEventActions: InputEventAction<
    GeographiesHost<Datum>,
    GeographiesInteractionOutput<Datum>
  >[];
  @Output() interactionOutput =
    new EventEmitter<GeographiesInteractionOutput<Datum> | null>();

  bounds: [[number, number], [number, number]] | undefined;
  feature: GeographiesFeature<TProperties, TGeometry> | undefined;
  layer: ResolvedGeographiesLayer<Datum, TProperties, TGeometry> | undefined;
  path: SVGPathElement | undefined;

  public geographies = inject<TComponent>(GEOGRAPHIES);

  get marks(): GeographiesComponent<Datum, TProperties, TGeometry> {
    return this.geographies;
  }

  getElements(): Observable<Element[]> {
    return this.geographies.pathsByLayer$.pipe(
      filter((layers) => !!layers),
      map((layers) => layers.flatMap((selections) => selections.nodes()))
    );
  }

  setupListeners(elements: Element[]): UnlistenFunction[] {
    if (this.inputEventActions?.length && this.inputEvent$) {
      this.events.push(EventType.Input);
    }

    return this.bindEventListeners(
      elements,
      this.buildInteractionListeners({
        hover: this.hoverActions?.length
          ? {
              pointerenter: (e, el) => this.onEnter(e, el),
              pointerleave: (e, el) => this.onLeave(e, el),
            }
          : undefined,
        hoverMove: this.hoverMoveActions?.length
          ? {
              pointerenter: (e, el) => this.onEnter(e, el),
              pointermove: (e, el) => this.onMove(e, el),
              pointerleave: (e, el) => this.onLeave(e, el),
            }
          : undefined,
        click: this.clickActions?.length
          ? {
              click: (e, el) => this.onClick(e, el),
            }
          : undefined,
      })
    );
  }

  onEnter(_: PointerEvent, el: Element): void {
    this.initFromElement(el);

    if (this.isEventAllowed(EventType.Hover)) {
      this.setPositionsFromElement();
      this.runActions(this.hoverActions, (a) => a.onStart(this.asHost()));
    } else if (this.isEventAllowed(EventType.HoverMove)) {
      this.runActions(this.hoverMoveActions, (a) => {
        if (a.initialize) {
          a.initialize(this.asHost());
        }
      });
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onMove(event: PointerEvent, _: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      this.setPositionsFromPointer(event);
      this.runActions(this.hoverMoveActions, (a) => a.onStart(this.asHost()));
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onLeave(_: PointerEvent, __: Element): void {
    if (this.isEventAllowed(EventType.Hover)) {
      this.runActions(this.hoverActions, (a) => a.onEnd(this.asHost()));
    } else if (this.isEventAllowed(EventType.HoverMove)) {
      this.runActions(this.hoverMoveActions, (a) => a.onEnd(this.asHost()));
    }
    this.resetDirective();
  }

  onClick(event: PointerEvent, el: Element): void {
    this.initFromElement(el);
    if (!this.preventAction.click) {
      if (this.hasEvent(EventType.Hover)) {
        this.setPositionsFromElement();
      } else {
        this.setPositionsFromPointer(event);
      }
      this.runActions(this.clickActions, (a) => a.onStart(this.asHost()));
    }
  }

  onClickRemove(): void {
    if (!this.preventAction.click) {
      this.runActions(this.clickActions, (a) => a.onEnd(this.asHost()));
      this.resetDirective();
    }
  }

  onInputEvent(inputValue: unknown): void {
    if (this.isEventAllowed(EventType.Input)) {
      if (inputValue === null || inputValue === undefined) {
        this.inputEventActions.forEach((action) =>
          action.onEnd(this.asHost(), inputValue)
        );
      } else {
        this.inputEventActions.forEach((action) =>
          action.onStart(this.asHost(), inputValue)
        );
      }
    }
  }

  initFromElement(el: Element): void {
    const path = el as SVGPathElement;
    this.path = path;
    const layerIndex = parseFloat(path.dataset['layerIndex'] ?? '');
    this.layer = this.geographies.config.layers[layerIndex];
    if (!this.layer) {
      throw new Error(
        `Geographies: the config has no layer with the index ${layerIndex} of the element that has the event.`
      );
    }
    const feature = select<
      SVGPathElement,
      GeographiesFeature<TProperties, TGeometry>
    >(path).datum();
    this.feature = feature;
    this.bounds = this.geographies.path.bounds(feature);
  }

  setPositionsFromElement(): void {
    if (!this.bounds) {
      return;
    }
    this.positionX = (this.bounds[1][0] - this.bounds[0][0]) / 2;
    this.positionY = (this.bounds[1][1] - this.bounds[0][1]) / 2;
  }

  getInteractionOutput(
    type: EventType
  ): GeographiesInteractionOutput<Datum> | null {
    const { feature, layer, path, positionX, positionY } = this;
    if (
      !feature ||
      !layer ||
      !path ||
      positionX === undefined ||
      positionY === undefined
    ) {
      return null;
    }
    const tooltipData = layer.tooltipData(feature);
    const anchor = { x: positionX, y: positionY };
    const position = new GeographiesTooltipPositioner(anchor);

    return {
      ...tooltipData,
      origin: path,
      anchor,
      defaultPosition: position.fromAnchor({
        x: 0,
        y: DEFAULT_TOOLTIP_Y_OFFSET,
      }),
      fromAnchor: (offset?: Partial<{ x: number; y: number }>) => {
        return position.fromAnchor({
          x: offset?.x ?? 0,
          y: offset?.y ?? DEFAULT_TOOLTIP_Y_OFFSET,
        });
      },
      customPosition: (positions: TooltipPosition[]) => {
        return position.customPosition(positions);
      },
      type,
    };
  }

  emitInteractionOutput(
    output: GeographiesInteractionOutput<Datum> | null
  ): void {
    this.interactionOutput.emit(output);
  }

  private resetDirective(): void {
    this.path = undefined;
    this.bounds = undefined;
    this.positionX = undefined;
    this.positionY = undefined;
    this.layer = undefined;
    this.feature = undefined;
  }
}
