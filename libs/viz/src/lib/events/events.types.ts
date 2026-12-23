import { Renderer2 } from '@angular/core';

export type UnlistenFunction = () => void;
export type ListenElement = HTMLElement | SVGElement;

export enum EventType {
  Click = 'click',
  Hover = 'hover',
  HoverMove = 'hoverMove',
  Input = 'input',
}

export interface EventAction<
  Host extends ActionHost<Output>,
  Output = unknown,
> {
  onStart: (host: Host) => void;
  onEnd: (host: Host) => void;
}

export interface HoverMoveAction<
  Host extends ActionHost<Output>,
  Output = unknown,
> extends EventAction<Host> {
  initialize?: (host: Host) => void;
}

export interface InputEventAction<
  Host extends ActionHost<Output>,
  Output = unknown,
> {
  /** Runs when `inputEvent$` emits a value. The type of the value is not known, so check it before using it. */
  onStart: (host: Host, inputValue: unknown) => void;
  /** Runs when `inputEvent$` emits `null` or `undefined`, which it receives as `inputValue`. */
  onEnd: (host: Host, inputValue: unknown) => void;
}

export interface ActionHost<Output> {
  /** Returns null if no element of the marks is active, or if the active element has no datum. */
  getInteractionOutput(type: EventType): Output | null;
  setPositionsFromElement(): void;
  setPositionsFromPointer(event: PointerEvent): void;
  disableOtherActions(eventType: EventType): void;
  resumeOtherActions(
    eventType: EventType,
    cancelCurrentActions?: boolean
  ): void;
  emitInteractionOutput(output: Output | null): void;
}

export interface MarksHost<
  Output,
  MarksComponent = unknown,
> extends ActionHost<Output> {
  marks: MarksComponent;
}

export interface EventStrategy {
  bindTo(elements: Element[], renderer: Renderer2): UnlistenFunction[];
}
