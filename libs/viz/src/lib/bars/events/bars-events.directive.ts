import { Directive, EventEmitter, inject, Input, Output } from '@angular/core';
import { select } from 'd3';
import { map, Observable } from 'rxjs';
import { DataValue } from '../../core/types/values';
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
import { BarDatum, BARS, BarsComponent } from '../bars.component';
import { BarsInteractionOutput } from './bars-interaction-output';
import { BarsTooltipPositioner } from './bars-tooltip-positioner';

export interface BarsHost<
  Datum,
  TOrdinalValue extends DataValue,
  TBarsComponent extends BarsComponent<Datum, TOrdinalValue> = BarsComponent<
    Datum,
    TOrdinalValue
  >,
> extends MarksHost<BarsInteractionOutput<Datum>, TBarsComponent> {
  getBarDatum(): BarDatum<TOrdinalValue> | null;
}

@Directive({
  selector: '[vicBarsEvents]',
})
export class BarsEventsDirective<
  Datum,
  TOrdinalValue extends DataValue,
  TBarsComponent extends BarsComponent<Datum, TOrdinalValue> = BarsComponent<
    Datum,
    TOrdinalValue
  >,
>
  extends EventsDirective<BarsHost<Datum, TOrdinalValue>>
  implements BarsHost<Datum, TOrdinalValue, TBarsComponent>
{
  @Input()
  hoverActions:
    | EventAction<
        BarsHost<Datum, TOrdinalValue>,
        BarsInteractionOutput<Datum>
      >[]
    | null;
  @Input()
  hoverMoveActions:
    | HoverMoveAction<
        BarsHost<Datum, TOrdinalValue>,
        BarsInteractionOutput<Datum>
      >[]
    | null;
  @Input()
  clickActions:
    | EventAction<
        BarsHost<Datum, TOrdinalValue>,
        BarsInteractionOutput<Datum>
      >[]
    | null;
  @Input()
  inputEventActions: InputEventAction<
    BarsHost<Datum, TOrdinalValue>,
    BarsInteractionOutput<Datum>
  >[];
  @Output() interactionOutput =
    new EventEmitter<BarsInteractionOutput<Datum> | null>();

  barDatum: BarDatum<TOrdinalValue> | undefined;
  origin: SVGRectElement | undefined;

  public bars = inject<TBarsComponent>(BARS);

  get marks(): TBarsComponent {
    return this.bars;
  }

  getElements(): Observable<Element[]> {
    return this.bars.bars$.pipe(map((sel) => sel.nodes()));
  }

  getBarDatum(): BarDatum<TOrdinalValue> | null {
    return this.barDatum ?? null;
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
          action.onEnd(this, inputValue)
        );
      } else {
        this.inputEventActions.forEach((action) =>
          action.onStart(this, inputValue)
        );
      }
    }
  }

  initFromElement(el: Element): void {
    this.origin = el as SVGRectElement;
    this.barDatum = select(
      el as SVGRectElement
    ).datum() as BarDatum<TOrdinalValue>;
  }

  setPositionsFromElement(): void {
    if (!this.origin) {
      return;
    }
    const barRect = this.origin.getBoundingClientRect();
    this.positionX = barRect.width / 2;
    this.positionY = barRect.height / 2;
  }

  getInteractionOutput(type: EventType): BarsInteractionOutput<Datum> | null {
    const { barDatum, origin, positionX, positionY } = this;
    if (
      !barDatum ||
      !origin ||
      positionX === undefined ||
      positionY === undefined
    ) {
      return null;
    }
    const datum = this.bars.getSourceDatumFromBarDatum(barDatum);
    if (datum === undefined) {
      return null;
    }
    const tooltipData = this.bars.getTooltipData(datum);
    const anchor = { x: positionX, y: positionY };
    const position = new BarsTooltipPositioner(anchor);

    return {
      ...tooltipData,
      origin,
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

  emitInteractionOutput(output: BarsInteractionOutput<Datum> | null): void {
    this.interactionOutput.emit(output);
  }

  private resetDirective(): void {
    this.barDatum = undefined;
    this.origin = undefined;
    this.positionX = undefined;
    this.positionY = undefined;
  }
}
