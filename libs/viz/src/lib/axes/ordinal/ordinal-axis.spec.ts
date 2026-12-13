import { ChangeDetectorRef, ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ChartLayoutService,
  XyChartScales,
  XyChartScalesService,
} from 'vizmarks';
import { scaleBand, scaleLinear, scalePoint } from 'd3';
import { DataValue } from '../../core/types/values';
import { OrdinalAxisStub } from '../../testing/stubs/ordinal-axis.stub';

describe('the OrdinalAxis mixin', () => {
  let abstractClass: OrdinalAxisStub<DataValue>;
  const mockElementRef = {
    nativeElement: {
      querySelector: jasmine.createSpy('querySelector'),
      style: {},
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OrdinalAxisStub,
        ChartLayoutService,
        XyChartScalesService,
        { provide: ElementRef, useValue: mockElementRef },
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    abstractClass = TestBed.inject(OrdinalAxisStub);
  });

  it('should be created', () => {
    expect(abstractClass).toBeTruthy();
  });

  describe('getScaleMismatch', () => {
    it('returns a message if the scale has no bandwidth', () => {
      const scales: XyChartScales = {
        x: scaleBand(),
        y: scaleLinear(),
        useTransition: false,
      };
      expect(abstractClass.getScaleMismatch(scales.y, 'y')).toMatch(
        /^The ordinal y axis was given a quantitative scale\. The axis must match the marks' y dimension/
      );
    });
    it('returns null if the scale has a bandwidth', () => {
      expect(
        abstractClass.getScaleMismatch(scaleBand<DataValue>(), 'y')
      ).toBeNull();
      expect(
        abstractClass.getScaleMismatch(scalePoint<DataValue>(), 'y')
      ).toBeNull();
    });
  });
});
