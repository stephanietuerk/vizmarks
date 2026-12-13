/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../../../charts/chart/chart-layout.service';
import { MapChartScalesService } from '../../../charts/map-chart/map-chart-scales.service';
import { MapPrimaryMarksStub } from '../../../testing/stubs/map-primary-marks.stub';

describe('MapPrimaryMarks abstract class', () => {
  let abstractClass: MapPrimaryMarksStub<any>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MapPrimaryMarksStub,
        ChartLayoutService,
        MapChartScalesService,
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    abstractClass = TestBed.inject(MapPrimaryMarksStub);
  });

  describe('ngOnInit()', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'subscribeToRanges');
      spyOn(abstractClass, 'subscribeToAttributeDataProperties');
    });
    it('calls subscribeToRanges once', () => {
      abstractClass.ngOnInit();
      expect(abstractClass.subscribeToRanges).toHaveBeenCalledTimes(1);
    });
    it('calls subscribeToAttributeProperties once', () => {
      abstractClass.ngOnInit();
      expect(
        abstractClass.subscribeToAttributeDataProperties
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('subscribeToAttributeProperties()', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'drawMarks');
    });
    it('sets attributeDataConfig', () => {
      abstractClass.subscribeToAttributeDataProperties();
      TestBed.inject(MapChartScalesService).updateAttributeProperties({
        scale: 'test scale' as any,
        config: 'test config' as any,
      });
      expect(abstractClass.attributeDataConfig).toEqual('test config' as any);
    });
    it('sets attributeDataScale', () => {
      abstractClass.subscribeToAttributeDataProperties();
      TestBed.inject(MapChartScalesService).updateAttributeProperties({
        scale: 'test scale' as any,
        config: 'test config' as any,
      });
      expect(abstractClass.attributeDataScale).toEqual('test scale' as any);
    });
    it('calls drawMarks()', () => {
      abstractClass.subscribeToAttributeDataProperties();
      TestBed.inject(MapChartScalesService).updateAttributeProperties({
        scale: 'test scale' as any,
        config: 'test config' as any,
      });
      expect(abstractClass.drawMarks).toHaveBeenCalledTimes(1);
    });
  });
});
