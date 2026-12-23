/* eslint-disable @typescript-eslint/no-explicit-any */
import { Renderer2 } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../../charts/chart/chart-layout.service';
import { EventType } from '../../events';
import { LINES, LinesComponent } from '../lines.component';
import { LinesEventsDirective } from './lines-events.directive';

describe('LinesEventsDirective', () => {
  let directive: LinesEventsDirective<any, LinesComponent<any>>;
  let linesStub: any;

  const genericScale: any = (v: any) => v;
  genericScale.domain = () => [0, 1];
  genericScale.range = () => [0, 1];

  beforeEach(() => {
    linesStub = {
      config: {
        spec: { pointerDetectionRadius: 10 },
        valueIndices: [0, 1],
        lines: [['a', [0, 1]]],
        x: { values: [1, 2] },
        y: { values: [3, 4] },
      },
      scales: {
        x: genericScale,
        y: genericScale,
        color: genericScale,
        useTransition: false,
      },
      ranges: { x: [0, 100], y: [100, 0] },
      getTooltipData: () => ({
        positionX: 1,
        positionY: 2,
        datum: {},
        color: 'red',
        values: { x: '1', y: '2', strokeColor: 'red' },
        type: EventType.HoverMove,
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        LinesEventsDirective,
        ChartLayoutService,
        Renderer2,
        { provide: LINES, useValue: linesStub },
      ],
    });
    directive = TestBed.inject(LinesEventsDirective);
    directive.lines = linesStub;
  });

  it("listens on the chart's svg element", () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    TestBed.inject(ChartLayoutService).connectElements(
      document.createElement('div'),
      svg
    );
    let elements: Element[] = [];
    directive.getElements().subscribe((els) => (elements = els));
    expect(elements).toEqual([svg]);
  });

  it('should return true if pointer is inside show tooltip radius', () => {
    spyOn(directive, 'getPointerDistanceFromPoint').and.returnValue(5);
    expect(directive.pointerIsInsideShowTooltipRadius(0, 0, 0)).toBeTrue();
  });

  it('should return false if pointer is outside show tooltip radius', () => {
    spyOn(directive, 'getPointerDistanceFromPoint').and.returnValue(15);
    expect(directive.pointerIsInsideShowTooltipRadius(0, 0, 0)).toBeFalse();
  });

  it('should return true if pointer is in chart area', () => {
    directive.positionX = 50;
    directive.positionY = 50;
    expect(directive.pointerIsInChartArea()).toBeTrue();
  });

  it('should return false if pointer is outside chart area', () => {
    directive.positionX = -10;
    directive.positionY = 50;
    expect(directive.pointerIsInChartArea()).toBeFalse();
  });

  describe('the closest point', () => {
    const getClosestPointIndex = () =>
      (directive as any)._getClosestPointIndex(
        directive.positionX,
        directive.positionY
      );

    beforeEach(() => {
      directive.positionX = 1;
      directive.positionY = 3;
    });

    it('is the closest of the points in all lines', () => {
      linesStub.config.x.values = [9, 5, 2];
      linesStub.config.y.values = [9, 5, 3];
      linesStub.config.lines = [
        ['a', [0, 1]],
        ['b', [2]],
      ];
      expect(getClosestPointIndex()).toBe(2);
    });

    it('is not a row that is in valueIndices but not in a line', () => {
      linesStub.config.lines = [['a', [1]]];
      expect(getClosestPointIndex()).toBe(1);
    });

    it('is the first in the data if two points are equally close', () => {
      linesStub.config.x.values = [9, 2, 2];
      linesStub.config.y.values = [9, 3, 3];
      linesStub.config.lines = [
        ['a', [0, 2]],
        ['b', [1]],
      ];
      expect(getClosestPointIndex()).toBe(1);
    });

    it('is undefined if there are no lines', () => {
      linesStub.config.lines = [];
      expect(getClosestPointIndex()).toBeUndefined();
    });
  });

  it('should emit interaction output', () => {
    spyOn(directive.interactionOutput, 'emit');
    const output: any = {
      positionX: 1,
      positionY: 2,
      datum: {},
      color: 'red',
      values: { x: '1', y: '2', strokeColor: 'red' },
      type: EventType.HoverMove,
    };
    directive.emitInteractionOutput(output);
    expect(directive.interactionOutput.emit).toHaveBeenCalledWith(output);
  });

  it('should call onEnter and run actions if allowed', () => {
    const action: any = { initialize: jasmine.createSpy('init') };
    directive.hoverMoveActions = [action];
    (directive as any).isEventAllowed = () => true;
    directive.onEnter({} as PointerEvent, {} as Element);
    expect(action.initialize).toHaveBeenCalledWith(directive);
  });

  it('should call onMove and callPointerEventActions if allowed and pointer is in chart area', () => {
    directive.hoverMoveActions = [];
    (directive as any).isEventAllowed = () => true;
    spyOn(directive, 'setPositionsFromPointer');
    directive.pointerIsInChartArea = () => true;
    const callPointerEventActionsSpy = spyOn(
      directive as any,
      'callPointerEventActions'
    );
    directive.onMove({} as PointerEvent, {} as Element);
    expect(directive.setPositionsFromPointer).toHaveBeenCalled();
    expect(callPointerEventActionsSpy).toHaveBeenCalled();
  });

  it('should call onLeave and run onEnd if actionActive', () => {
    const action: any = { onEnd: jasmine.createSpy('onEnd') };
    directive.hoverMoveActions = [action];
    (directive as any).isEventAllowed = () => true;
    directive.actionActive = true;
    directive.onLeave({} as PointerEvent, {} as Element);
    expect(action.onEnd).toHaveBeenCalledWith(directive);
    expect(directive.actionActive).toBeFalse();
  });

  it('should call onClick and callPointerEventActions if allowed and pointer is in chart area', () => {
    directive.clickActions = [];
    (directive as any).isEventAllowed = () => true;
    spyOn(directive, 'setPositionsFromPointer');
    directive.pointerIsInChartArea = () => true;
    const callPointerEventActionsSpy = spyOn(
      directive as any,
      'callPointerEventActions'
    );
    directive.onClick({} as PointerEvent, {} as Element);
    expect(directive.setPositionsFromPointer).toHaveBeenCalled();
    expect(callPointerEventActionsSpy).toHaveBeenCalled();
  });

  it('should call onClickRemove and run onEnd for each clickAction', () => {
    const action: any = { onEnd: jasmine.createSpy('onEnd') };
    directive.clickActions = [action];
    (directive as any).isEventAllowed = () => true;
    directive.onClickRemove();
    expect(action.onEnd).toHaveBeenCalledWith(directive);
  });

  it('should call onInputEvent and run onStart/onEnd for each inputEventAction', () => {
    const onStart = jasmine.createSpy('onStart');
    const onEnd = jasmine.createSpy('onEnd');
    directive.inputEventActions = [{ onStart, onEnd }];
    (directive as any).isEventAllowed = () => true;
    directive.onInputEvent('value');
    expect(onStart).toHaveBeenCalledWith(directive, 'value');
    directive.onInputEvent(null);
    expect(onEnd).toHaveBeenCalledWith(directive, null);
  });

  it('has no interaction output if no point is active', () => {
    expect(directive.getInteractionOutput(EventType.HoverMove)).toBeNull();
  });

  it('does not run actions if there are no lines', () => {
    const action = jasmine.createSpyObj('action', ['onStart', 'onEnd']);
    linesStub.config.lines = [];
    linesStub.config.spec.pointerDetectionRadius = null;
    directive.hoverMoveActions = [action];
    (directive as any).isEventAllowed = () => true;
    spyOn(directive, 'setPositionsFromPointer');
    directive.positionX = 1;
    directive.positionY = 3;
    directive.onMove({} as PointerEvent, {} as Element);
    expect(action.onStart).not.toHaveBeenCalled();
  });
});
