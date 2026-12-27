/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { XyChartScales, XyChartScalesService } from './xy-chart-scales.service';

describe('XyChartScalesService', () => {
  let service: XyChartScalesService;
  const x = (() => 'x') as any;
  const y = (() => 'y') as any;
  const kinds: XyChartScales['kinds'] = { x: 'ordinal', y: 'quantitative' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZoneChangeDetection(), XyChartScalesService],
    });
    service = TestBed.inject(XyChartScalesService);
  });

  it('does not emit before scales exist', () => {
    const values: XyChartScales[] = [];
    service.scales$.subscribe((s) => values.push(s));
    expect(values).toEqual([]);
    expect(service.scales()).toBeNull();
  });

  it('merges partial updates and emits each one synchronously', () => {
    const values: XyChartScales[] = [];
    service.scales$.subscribe((s) => values.push(s));
    service.updateScales({ x, useTransition: false });
    expect(values.length).toBe(1);
    service.updateScales({ y });
    service.updateScales({ useTransition: true });
    expect(values as any).toEqual([
      { x, useTransition: false },
      { x, y, useTransition: false },
      { x, y, useTransition: true },
    ]);
    expect(service.scales()).toBe(values[2]);
  });

  it('keeps the kinds when an update does not set them', () => {
    service.updateScales({ x, y, kinds, useTransition: false });
    service.updateScales({ y: x, useTransition: true });
    expect(service.scales()).toEqual({
      x,
      y: x,
      kinds,
      useTransition: true,
    });
  });

  it('replaces the kinds when an update sets them', () => {
    service.updateScales({ x, y, kinds, useTransition: false });
    const swapped: XyChartScales['kinds'] = { x: 'quantitative', y: 'ordinal' };
    service.updateScales({ x: y, y: x, kinds: swapped });
    expect(service.scales()).toEqual({
      x: y,
      y: x,
      kinds: swapped,
      useTransition: false,
    });
  });

  it('emits the current scales synchronously to a late subscriber', () => {
    service.updateScales({ x, y, kinds, useTransition: false });
    const values: XyChartScales[] = [];
    service.scales$.subscribe((s) => values.push(s));
    expect(values).toEqual([{ x, y, kinds, useTransition: false }]);
  });

  it('emits again when an update does not change any value', () => {
    const values: XyChartScales[] = [];
    service.scales$.subscribe((s) => values.push(s));
    service.updateScales({ x, y, useTransition: false });
    service.updateScales({ x, y, useTransition: false });
    expect(values.length).toBe(2);
  });

  it('emits inside the Angular zone when updated from outside it', () => {
    const inZone: boolean[] = [];
    service.scales$.subscribe(() => inZone.push(NgZone.isInAngularZone()));
    TestBed.inject(NgZone).runOutsideAngular(() =>
      service.updateScales({ x, y })
    );
    expect(inZone).toEqual([true]);
  });

  describe('multiple', () => {
    it('is undefined until the chart sets it', () => {
      expect(service.multiple()).toBeUndefined();
    });

    it('holds the value that the chart sets, and emits when it changes', () => {
      let changes = 0;
      service.multipleChanged$.subscribe(() => changes++);
      service.setMultiple('a');
      expect(service.multiple()).toBe('a');
      expect(changes).toBe(1);
      service.setMultiple('b');
      service.setMultiple(undefined);
      expect(service.multiple()).toBeUndefined();
      expect(changes).toBe(3);
    });

    it('does not emit for the same value, and compares Dates by time', () => {
      let changes = 0;
      service.multipleChanged$.subscribe(() => changes++);
      service.setMultiple(new Date(1));
      service.setMultiple(new Date(1));
      service.setMultiple(undefined);
      service.setMultiple(undefined);
      expect(changes).toBe(2);
    });
  });
});
