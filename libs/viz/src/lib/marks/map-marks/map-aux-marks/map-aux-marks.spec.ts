/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../../../charts/chart/chart-layout.service';
import { MapChartScalesService } from '../../../charts/map-chart/map-chart-scales.service';
import { MapAuxMarksStub } from '../../../testing/stubs/map-aux-marks.stub';

describe('MapAuxMarksBase abstract class', () => {
  let abstractClass: MapAuxMarksStub<any>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MapAuxMarksStub,
        ChartLayoutService,
        MapChartScalesService,
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    abstractClass = TestBed.inject(MapAuxMarksStub);
  });

  describe('ngOnInit()', () => {
    beforeEach(() => {
      spyOn(abstractClass, 'subscribeToAttributeDataProperties');
    });
    it('calls subscribeToAttributeDataProperties once', () => {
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
