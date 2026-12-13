/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeDetectorRef, ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartLayoutService, XyChartScalesService } from 'vizmarks';
import { Axis } from 'd3';
import { XyAxisStub } from '../../testing/stubs/xy-axis.stub';
import { Ticks } from '../ticks/ticks';
import { VicXOrdinalAxisConfigBuilder } from '../x-ordinal/x-ordinal-axis-builder';
import { VicXQuantitativeAxisConfigBuilder } from '../x-quantitative/x-quantitative-axis-builder';

describe('the XyAxis abstract class', () => {
  let abstractClass: XyAxisStub<number, Ticks<number>>;
  const mockElementRef = {
    nativeElement: {
      querySelector: jasmine.createSpy('querySelector'),
      style: {},
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        XyAxisStub,
        ChartLayoutService,
        XyChartScalesService,
        { provide: ElementRef, useValue: mockElementRef },
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    abstractClass =
      TestBed.inject<XyAxisStub<number, Ticks<number>>>(XyAxisStub);
  });

  describe('initFromConfig', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'drawMarks');
    });
    it('calls drawMarks once', () => {
      abstractClass.initFromConfig();
      expect(abstractClass.drawMarks).toHaveBeenCalledTimes(1);
    });
  });

  describe('setAxisFromScaleAndConfig', () => {
    let tickSizeOuterSpy: jasmine.Spy;
    beforeEach(() => {
      const axis = jasmine.createSpyObj<Axis<number>>('axis', [
        'tickSizeOuter',
      ]);
      tickSizeOuterSpy = axis.tickSizeOuter;
      abstractClass.axisFunction = () => axis;
      spyOn(abstractClass, 'setTicks');
      abstractClass.scale = 'class scale' as any;
    });
    it('calls tickSizeOuter once with the correct value if tickSizeOuter is defined', () => {
      abstractClass.config = new VicXOrdinalAxisConfigBuilder()
        .ticks((t) => t.sizeOuter(3))
        .getConfig();
      abstractClass.setAxisFromScaleAndConfig();
      expect(tickSizeOuterSpy).toHaveBeenCalledOnceWith(3);
    });
    it('does not call tickSizeOuter if tickSizeOuter is undefined', () => {
      tickSizeOuterSpy.calls.reset();
      abstractClass.config =
        new VicXQuantitativeAxisConfigBuilder().getConfig();
      abstractClass.setAxisFromScaleAndConfig();
      expect(tickSizeOuterSpy).not.toHaveBeenCalled();
    });
    it('calls setTicks once with tickFormat if tickFormat is truthy', () => {
      abstractClass.config = new VicXOrdinalAxisConfigBuilder()
        .ticks((t) => t.format('.1f'))
        .getConfig();
      abstractClass.setAxisFromScaleAndConfig();
      expect(abstractClass.setTicks).toHaveBeenCalledOnceWith('.1f');
    });
    it('does not call setTicks if tickFormat is falsy', () => {
      abstractClass.config = new VicXOrdinalAxisConfigBuilder().getConfig();
      abstractClass.setAxisFromScaleAndConfig();
      expect(abstractClass.setTicks).not.toHaveBeenCalled();
    });
  });

  describe('drawMarks', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'setAxisFunction');
      spyOn(abstractClass, 'setTranslate');
      spyOn(abstractClass, 'setScale');
      spyOn(abstractClass, 'setAxisFromScaleAndConfig');
      spyOn(abstractClass, 'drawAxis');
      abstractClass.config = {
        grid: true,
      } as any;
    });
    it('calls setAxisFunction once', () => {
      abstractClass.initFromConfig();
      expect(abstractClass.setAxisFunction).toHaveBeenCalledTimes(1);
    });
    it('calls setTranslate once', () => {
      abstractClass.initFromConfig();
      expect(abstractClass.setTranslate).toHaveBeenCalledTimes(1);
    });
    it('calls setScale once', () => {
      abstractClass.drawMarks();
      expect(abstractClass.setScale).toHaveBeenCalledTimes(1);
    });
    it('calls setAxisFromScaleAndConfig once', () => {
      abstractClass.drawMarks();
      expect(abstractClass.setAxisFromScaleAndConfig).toHaveBeenCalledTimes(1);
    });
    it('calls drawAxis once', () => {
      abstractClass.drawMarks();
      expect(abstractClass.drawAxis).toHaveBeenCalledTimes(1);
    });
  });
});
