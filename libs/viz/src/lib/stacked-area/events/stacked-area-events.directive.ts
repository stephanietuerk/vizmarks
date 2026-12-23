import { Directive, EventEmitter, Input, Output, inject } from '@angular/core';
import { InternSet, least } from 'd3';
import { Observable, map } from 'rxjs';
import { DataValue } from '../../core/types/values';
import { isDate } from '../../core/utilities/type-guards';
import {
  DEFAULT_TOOLTIP_Y_OFFSET,
  EventAction,
  EventType,
  EventsDirective,
  HoverMoveAction,
  InputEventAction,
  MarksHost,
  UnlistenFunction,
} from '../../events';
import { TooltipPosition } from '../../tooltips';
import { STACKED_AREA, StackedAreaComponent } from '../stacked-area.component';
import { StackedAreaInteractionOutput } from './stacked-area-interaction-output';
import { StackedAreaTooltipPositioner } from './stacked-area-tooltip-positioner';

export type StackedAreaHost<
  Datum,
  TCategoricalValue extends DataValue,
  TStackedAreaComponent extends StackedAreaComponent<Datum, TCategoricalValue> =
    StackedAreaComponent<Datum, TCategoricalValue>,
> = MarksHost<
  StackedAreaInteractionOutput<Datum, TCategoricalValue>,
  TStackedAreaComponent
>;

@Directive({
  selector: '[vicStackedAreaEvents]',
})
export class StackedAreaEventsDirective<
  Datum,
  TCategoricalValue extends DataValue,
  TStackedAreaComponent extends StackedAreaComponent<Datum, TCategoricalValue> =
    StackedAreaComponent<Datum, TCategoricalValue>,
>
  extends EventsDirective<StackedAreaHost<Datum, TCategoricalValue>>
  implements StackedAreaHost<Datum, TCategoricalValue>
{
  @Input()
  hoverMoveActions:
    | HoverMoveAction<
        StackedAreaHost<Datum, TCategoricalValue>,
        StackedAreaInteractionOutput<Datum, TCategoricalValue>
      >[]
    | null;
  @Input()
  clickActions:
    | EventAction<
        StackedAreaHost<Datum, TCategoricalValue>,
        StackedAreaInteractionOutput<Datum, TCategoricalValue>
      >[]
    | null;
  @Input()
  inputEventActions: InputEventAction<
    StackedAreaHost<Datum, TCategoricalValue>,
    StackedAreaInteractionOutput<Datum, TCategoricalValue>
  >[];
  @Output() interactionOutput = new EventEmitter<StackedAreaInteractionOutput<
    Datum,
    TCategoricalValue
  > | null>();

  closestXIndicies: number[] = [];
  categoryYMin: number | undefined;
  categoryYMax: number | undefined;
  categoryIndex: number | undefined;

  public stackedArea = inject<TStackedAreaComponent>(STACKED_AREA);

  get marks(): StackedAreaComponent<Datum, TCategoricalValue> {
    return this.stackedArea;
  }

  getElements(): Observable<Element[]> {
    return this.stackedArea.stackedAreas$.pipe(map((sel) => sel.nodes()));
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
          a.initialize(this.asHost());
        }
      });
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onMove(event: PointerEvent, _: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      this.setPositionsFromPointer(event);
      if (this.pointerIsInChartArea()) {
        this.setClosestXIndicies();
        this.setClosestDatumPosition();
        this.runActions(this.hoverMoveActions, (a) => a.onStart(this.asHost()));
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onLeave(_: PointerEvent, __: Element): void {
    if (this.isEventAllowed(EventType.HoverMove)) {
      this.runActions(this.hoverMoveActions, (a) => a.onEnd(this.asHost()));
    }
    this.resetDirective();
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onClick(event: PointerEvent, _: Element): void {
    if (this.isEventAllowed(EventType.Click)) {
      this.setPositionsFromPointer(event);
      this.runActions(this.clickActions, (a) => a.onStart(this.asHost()));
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

  onClickRemove(): void {
    if (!this.preventAction.click) {
      this.runActions(this.clickActions, (a) => a.onEnd(this.asHost()));
      this.resetDirective();
    }
  }

  setPositionsFromElement(): void {
    return;
  }

  pointerIsInChartArea(): boolean {
    const { positionX, positionY } = this;
    if (positionX === undefined || positionY === undefined) {
      return false;
    }
    return (
      positionX > this.stackedArea.ranges.x[0] &&
      positionX < this.stackedArea.ranges.x[1] &&
      positionY > this.stackedArea.ranges.y[1] &&
      positionY < this.stackedArea.ranges.y[0]
    );
  }

  setClosestXIndicies(): void {
    const { positionX } = this;
    if (positionX === undefined) {
      this.closestXIndicies = [];
      return;
    }
    const uniqueXValues = [
      ...new InternSet(
        this.stackedArea.config.x.values.filter(
          (x) => x !== null && x !== undefined
        )
      ),
    ];
    const closestXValue = least(uniqueXValues, (x) =>
      Math.abs((this.stackedArea.scales.x(x) ?? NaN) - positionX)
    );
    if (isDate(closestXValue)) {
      this.closestXIndicies = this.stackedArea.config.valueIndices.filter(
        (i) => {
          const x = this.stackedArea.config.x.values[i];
          return isDate(x) && x.getTime() === closestXValue.getTime();
        }
      );
    } else {
      this.closestXIndicies = this.stackedArea.config.valueIndices.filter(
        (i) => this.stackedArea.config.x.values[i] === closestXValue
      );
    }
  }

  setClosestDatumPosition(): void {
    const dataAtXValue = this.stackedArea.config.series
      .flatMap((strat) => strat)
      .filter(({ i }) => i !== undefined && this.closestXIndicies.includes(i));
    const coordinateData = dataAtXValue.map((d) => ({
      categoryYMin: this.stackedArea.scales.y(d[1]),
      categoryYMax: this.stackedArea.scales.y(d[0]),
      i: d.i,
    }));
    const { positionY } = this;
    const closestDatumIndex = coordinateData.findIndex(
      ({ categoryYMin, categoryYMax }) =>
        positionY !== undefined &&
        categoryYMin !== undefined &&
        categoryYMax !== undefined &&
        positionY >= categoryYMin &&
        positionY <= categoryYMax
    );
    const closestDatum =
      closestDatumIndex === -1 ? undefined : coordinateData[closestDatumIndex];
    this.categoryYMin = closestDatum?.categoryYMin;
    this.categoryYMax = closestDatum?.categoryYMax;
    this.categoryIndex = closestDatum ? closestDatumIndex : undefined;
  }

  getInteractionOutput(
    type: EventType
  ): StackedAreaInteractionOutput<Datum, TCategoricalValue> | null {
    if (!this.closestXIndicies.length) {
      return null;
    }
    const tooltipData = this.stackedArea.getTooltipData(
      this.closestXIndicies,
      this.categoryYMin,
      this.categoryYMax,
      this.categoryIndex
    );
    const position = new StackedAreaTooltipPositioner(tooltipData.anchor);

    return {
      ...tooltipData,
      defaultPosition: position.fromAnchor('area', {
        x: 0,
        y: DEFAULT_TOOLTIP_Y_OFFSET,
      }),
      defaultPositionFromArea: position.fromAnchor('area', {
        x: 0,
        y: DEFAULT_TOOLTIP_Y_OFFSET,
      }),
      defaultPositionFromChart: position.fromAnchor('chart', {
        x: 0,
        y: DEFAULT_TOOLTIP_Y_OFFSET,
      }),
      fromAnchor: (
        relativeTo: 'area' | 'chart',
        offset?: Partial<{ x: number; y: number }>
      ) => {
        return position.fromAnchor(relativeTo, {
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
    output: StackedAreaInteractionOutput<Datum, TCategoricalValue> | null
  ): void {
    this.interactionOutput.emit(output);
  }

  resetDirective(): void {
    this.closestXIndicies = [];
    this.categoryYMin = undefined;
    this.categoryYMax = undefined;
    this.categoryIndex = undefined;
  }
}
