/* eslint-disable  @typescript-eslint/no-explicit-any */
import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../../../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../../../charts/chart/config/chart-builder';
import { XyChartScalesService } from '../../../charts/xy-chart/xy-chart-scales.service';
import { XyPrimaryMarksStub } from '../../../testing/stubs/xy-data-marks.stub';

describe('XyPrimaryMarks abstract class', () => {
  let abstractClass: XyPrimaryMarksStub<any>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        XyPrimaryMarksStub,
        ChartLayoutService,
        XyChartScalesService,
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    abstractClass = TestBed.inject(XyPrimaryMarksStub);
  });

  describe('ngOnInit()', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'subscribeToRanges');
      spyOn(abstractClass, 'subscribeToScales');
    });
    it('calls subscribeToRanges()', () => {
      abstractClass.ngOnInit();
      expect(abstractClass.subscribeToRanges).toHaveBeenCalledTimes(1);
    });
    it('calls subscribeToScales()', () => {
      abstractClass.ngOnInit();
      expect(abstractClass.subscribeToScales).toHaveBeenCalledTimes(1);
    });
  });

  describe('subscribeToRanges', () => {
    let setChartScalesFromRangesSpy: jasmine.Spy;
    const setWidth = (width: number) =>
      TestBed.inject(ChartLayoutService).setConfig(
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(width)
          .maxHeight(100)
          .margin({ top: 0, right: 0, bottom: 0, left: 20 })
          .getConfig()
      );
    beforeEach(() => {
      setWidth(400);
      setChartScalesFromRangesSpy = spyOn(
        abstractClass,
        'setChartScalesFromRanges'
      );
      spyOn(abstractClass, 'initFromConfig');
    });

    it('sets ranges to the emitted value from the subscription', () => {
      abstractClass.subscribeToRanges();
      expect(abstractClass.ranges).toEqual({ x: [20, 400], y: [100, 0] });
    });

    describe('if scales are defined and all required scales are defined', () => {
      beforeEach(() => {
        abstractClass.scales = {
          x: 'test x',
          y: 'test y',
        } as any;
        abstractClass.requiredScales = ['x', 'y'];
      });
      it('calls setChartScalesFromRanges once with the correct values', () => {
        abstractClass.subscribeToRanges();
        setChartScalesFromRangesSpy.calls.reset();
        setWidth(500);
        expect(abstractClass.setChartScalesFromRanges).toHaveBeenCalledTimes(1);
      });
    });

    describe('if scales are not defined', () => {
      beforeEach(() => {
        abstractClass.scales = null as any;
        abstractClass.requiredScales = ['x', 'y'];
      });
      it('does not call setChartScalesFromRanges', () => {
        abstractClass.subscribeToRanges();
        setChartScalesFromRangesSpy.calls.reset();
        setWidth(500);
        expect(abstractClass.setChartScalesFromRanges).not.toHaveBeenCalled();
      });
      it('calls initFromConfig', () => {
        abstractClass.subscribeToRanges();
        expect(abstractClass.initFromConfig).toHaveBeenCalledTimes(1);
      });
    });

    describe('if not all required scales are defined', () => {
      beforeEach(() => {
        abstractClass.scales = {
          x: 'test x',
          y: null,
        } as any;
        abstractClass.requiredScales = ['x', 'y'];
      });
      it('does not call setChartScalesFromRanges', () => {
        abstractClass.subscribeToRanges();
        setChartScalesFromRangesSpy.calls.reset();
        setWidth(500);
        expect(abstractClass.setChartScalesFromRanges).not.toHaveBeenCalled();
      });
    });
  });

  describe('subscribeToScales()', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'drawMarks');
    });

    describe('if scales are defined', () => {
      beforeEach(() => {
        abstractClass.scales = {
          x: undefined as any,
          y: undefined as any,
          kinds: undefined as any,
          useTransition: undefined as any,
        };
      });
      it('sets scales to the emitted value from the subscription', () => {
        abstractClass.subscribeToScales();
        TestBed.inject(XyChartScalesService).updateScales({
          x: 'test x' as any,
          y: 'test y' as any,
          kinds: { x: 'ordinal', y: 'quantitative' },
          useTransition: true,
        });
        expect(abstractClass.scales).toEqual({
          x: 'test x' as any,
          y: 'test y' as any,
          kinds: { x: 'ordinal', y: 'quantitative' },
          useTransition: true,
        });
      });
      it('calls drawMarks once with the correct values', () => {
        abstractClass.subscribeToScales();
        TestBed.inject(XyChartScalesService).updateScales({
          x: 'test x' as any,
          y: 'test y' as any,
          useTransition: true,
        });
        expect(abstractClass.drawMarks).toHaveBeenCalledTimes(1);
      });
    });

    describe('if the scales do not fit the config', () => {
      let markForCheck: jasmine.Spy;

      beforeEach(() => {
        abstractClass.scales = {
          x: undefined as any,
          y: undefined as any,
          kinds: undefined as any,
          useTransition: undefined as any,
        };
        spyOn(abstractClass as any, 'scalesFitConfig').and.callFake(
          () => (abstractClass.scales.x as any) === 'fits'
        );
        markForCheck = spyOn(TestBed.inject(ChangeDetectorRef), 'markForCheck');
        abstractClass.subscribeToScales();
        TestBed.inject(XyChartScalesService).updateScales({
          x: 'does not fit' as any,
          y: 'test y' as any,
          useTransition: true,
        });
      });
      it('sets scales but does not call drawMarks', () => {
        expect(abstractClass.scales.x).toEqual('does not fit' as any);
        expect(abstractClass.drawMarks).not.toHaveBeenCalled();
      });
      it('marks the component for check', () => {
        expect(markForCheck).toHaveBeenCalledTimes(1);
      });
      it('calls drawMarks on the next update whose scales fit', () => {
        TestBed.inject(XyChartScalesService).updateScales({
          x: 'fits' as any,
        });
        expect(abstractClass.drawMarks).toHaveBeenCalledTimes(1);
      });
    });

    describe('if scales are not defined', () => {
      it('does not call drawMarks', () => {
        abstractClass.subscribeToScales();
        expect(abstractClass.drawMarks).not.toHaveBeenCalled();
      });
      it('does not set scales', () => {
        abstractClass.subscribeToScales();
        expect(() => abstractClass.scales).toThrowError(
          /read before the chart had any/
        );
      });
    });
  });

  describe('getTransitionDuration', () => {
    beforeEach(() => {
      TestBed.inject(ChartLayoutService).setConfig(
        new VicChartConfigBuilder().transitionDuration(123).getConfig()
      );
    });
    it("returns the chart's transitionDuration if useTransition is true", () => {
      abstractClass.scales = {
        useTransition: true,
      } as any;
      expect(abstractClass.getTransitionDuration()).toEqual(123);
    });
    it('returns 0 if useTransition is false', () => {
      abstractClass.scales = {
        useTransition: false,
      } as any;
      expect(abstractClass.getTransitionDuration()).toEqual(0);
    });
  });
});
