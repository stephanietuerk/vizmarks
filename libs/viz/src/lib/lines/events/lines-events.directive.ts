import { Directive, EventEmitter, inject, Input, Output } from '@angular/core';
import { least, sort } from 'd3';
import { Observable, of } from 'rxjs';
import { ChartLayoutService } from '../../charts/chart/chart-layout.service';
import { ContinuousValue, NumberValue } from '../../core/types/values';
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
import { LinesMarkerDatum } from '../config/lines-config';
import {
  LINES,
  LinesComponent,
  LinesGroupSelection,
  MarkerSelection,
} from '../lines.component';
import { LinesInteractionOutput } from './lines-interaction-output';
import { LinesTooltipPositioner } from './lines-tooltip-positioner';

export interface LinesHost<
  Datum,
  TLinesComponent extends LinesComponent<Datum> = LinesComponent<Datum>,
> extends MarksHost<LinesInteractionOutput<Datum>, TLinesComponent> {
  /** Returns undefined if no point is active. */
  getClosestPointIndex(): number | undefined;
  getClosestLineGroup(): LinesGroupSelection;
  getOtherLineGroups(): LinesGroupSelection;
  getClosestMarker(): MarkerSelection;
  getOtherMarkers(): MarkerSelection;
}

@Directive({
  selector: '[vicLinesEvents]',
})
export class LinesEventsDirective<
  Datum,
  TLinesComponent extends LinesComponent<Datum> = LinesComponent<Datum>,
>
  extends EventsDirective<LinesHost<Datum>>
  implements LinesHost<Datum>
{
  @Input()
  hoverMoveActions:
    HoverMoveAction<LinesHost<Datum>, LinesInteractionOutput<Datum>>[] | null;
  @Input()
  clickActions:
    EventAction<LinesHost<Datum>, LinesInteractionOutput<Datum>>[] | null;
  @Input()
  inputEventActions: InputEventAction<
    LinesHost<Datum>,
    LinesInteractionOutput<Datum>
  >[];
  @Output() interactionOutput =
    new EventEmitter<LinesInteractionOutput<Datum> | null>();

  closestPointIndex: number | undefined;
  actionActive: boolean = false;

  public lines = inject<TLinesComponent>(LINES);
  private readonly layout = inject(ChartLayoutService);

  get marks(): LinesComponent<Datum> {
    return this.lines;
  }

  getElements(): Observable<Element[]> {
    const svg = this.layout.svgElement();
    return of(svg ? [svg] : []);
  }

  getClosestPointIndex(): number | undefined {
    return this.closestPointIndex;
  }

  getClosestLineGroup(): LinesGroupSelection {
    const index = this.getClosestPointIndex();
    return this.marks.lineGroups.filter(
      ([category]) =>
        index !== undefined &&
        this.marks.config.color.values[index] === category
    );
  }

  getOtherLineGroups(): LinesGroupSelection {
    const index = this.getClosestPointIndex();
    return this.marks.lineGroups.filter(
      ([category]) =>
        index === undefined ||
        this.marks.config.color.values[index] !== category
    );
  }

  getClosestMarker(): MarkerSelection {
    return this.marks.lineGroups
      .selectAll<SVGCircleElement, LinesMarkerDatum>('circle')
      .filter((d) => d.index === this.getClosestPointIndex());
  }

  getOtherMarkers(): MarkerSelection {
    return this.marks.lineGroups
      .selectAll<SVGCircleElement, LinesMarkerDatum>('circle')
      .filter((d) => d.index !== this.getClosestPointIndex());
  }

  setupListeners(elements: Element[]): UnlistenFunction[] {
    if (this.inputEventActions?.length && this.inputEvent$) {
      this.events.push(EventType.Input);
    }

    return this.bindEventListeners(
      elements,
      this.buildInteractionListeners({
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onEnter(_: PointerEvent, __: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      this.runActions(this.hoverMoveActions, (a) => {
        if (a.initialize) {
          a.initialize(this);
        }
      });
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onMove(event: PointerEvent, _: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      this.setPositionsFromPointer(event);
      if (this.pointerIsInChartArea()) {
        this.callPointerEventActions(
          EventType.HoverMove,
          this.hoverMoveActions
        );
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onLeave(_: PointerEvent, __: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      if (this.actionActive) {
        this.runActions(this.hoverMoveActions, (a) => a.onEnd(this));
        this.actionActive = false;
      }
      this.resetDirective();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onClick(event: PointerEvent, __: Element): void {
    if (this.isEventAllowed(EventType.Click)) {
      this.setPositionsFromPointer(event);
      if (this.pointerIsInChartArea()) {
        this.callPointerEventActions(EventType.Click, this.clickActions);
      }
    }
  }

  onClickRemove(): void {
    if (this.isEventAllowed(EventType.Click)) {
      this.runActions(this.clickActions, (a) => a.onEnd(this));
    }
  }

  onInputEvent(inputValue: unknown): void {
    if (this.isEventAllowed(EventType.Input)) {
      if (inputValue === null || inputValue === undefined) {
        this.inputEventActions.forEach((action) =>
          action.onEnd(this, inputValue)
        );
      } else {
        this.inputEventActions.forEach((action) =>
          action.onStart(this, inputValue)
        );
      }
    }
  }

  pointerIsInChartArea(): boolean {
    const { positionX, positionY } = this;
    if (positionX === undefined || positionY === undefined) {
      return false;
    }
    return (
      positionX > this.lines.ranges.x[0] &&
      positionX < this.lines.ranges.x[1] &&
      positionY > this.lines.ranges.y[1] &&
      positionY < this.lines.ranges.y[0]
    );
  }

  private callPointerEventActions(
    type: EventType,
    actions: EventAction<LinesHost<Datum>>[] | null
  ): void {
    if (!this.isEventAllowed(type)) return;

    const { positionX, positionY } = this;
    if (positionX === undefined || positionY === undefined) return;

    this.closestPointIndex = this._getClosestPointIndex(positionX, positionY);

    if (
      this.closestPointIndex !== undefined &&
      this.pointerIsInsideShowTooltipRadius(
        this.closestPointIndex,
        positionX,
        positionY
      )
    ) {
      this.runActions(actions, (a) => a.onStart(this));
      this.actionActive = true;
    } else {
      this.closestPointIndex = undefined;
      if (this.actionActive) {
        this.runActions(actions, (a) => a.onEnd(this));
        this.actionActive = false;
      }
    }
  }

  protected _getClosestPointIndex(
    pointerX: number,
    pointerY: number
  ): number | undefined {
    // In data order, so that if two points are equally close, the first in the data is chosen.
    const drawnIndices = sort(
      this.lines.config.lines.flatMap(([, indices]) => indices)
    );
    return least(drawnIndices, (i) =>
      this.getPointerDistanceFromPoint(
        this.lines.config.x.values[i],
        this.lines.config.y.values[i],
        pointerX,
        pointerY
      )
    );
  }

  /** Returns NaN for a point that has a missing value or no position. */
  getPointerDistanceFromPoint(
    xValue: ContinuousValue | null | undefined,
    yValue: NumberValue,
    pointerX: number,
    pointerY: number
  ): number {
    if (
      xValue === null ||
      xValue === undefined ||
      yValue === null ||
      yValue === undefined
    ) {
      return NaN;
    }
    const x = this.lines.scales.x(xValue) ?? NaN;
    const y = this.lines.scales.y(yValue) ?? NaN;
    return Math.hypot(x - pointerX, y - pointerY);
  }

  pointerIsInsideShowTooltipRadius(
    closestPointIndex: number,
    pointerX: number,
    pointerY: number
  ): boolean {
    if (!this.lines.config.spec.pointerDetectionRadius) {
      return true;
    } else {
      const cursorDistanceFromPoint = this.getPointerDistanceFromPoint(
        this.lines.config.x.values[closestPointIndex],
        this.lines.config.y.values[closestPointIndex],
        pointerX,
        pointerY
      );
      return (
        cursorDistanceFromPoint < this.lines.config.spec.pointerDetectionRadius
      );
    }
  }

  setPositionsFromElement(): void {
    return;
  }

  getInteractionOutput(type: EventType): LinesInteractionOutput<Datum> | null {
    if (this.closestPointIndex === undefined) {
      return null;
    }
    const tooltipData = this.lines.getTooltipData(this.closestPointIndex);
    const position = new LinesTooltipPositioner({
      x: tooltipData.anchor.x,
      y: tooltipData.anchor.y,
    });

    return {
      ...tooltipData,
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

  emitInteractionOutput(output: LinesInteractionOutput<Datum> | null): void {
    this.interactionOutput.emit(output);
  }

  private resetDirective(): void {
    this.closestPointIndex = undefined;
    this.positionX = undefined;
    this.positionY = undefined;
  }
}
