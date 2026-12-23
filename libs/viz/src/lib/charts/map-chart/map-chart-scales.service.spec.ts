/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  MapChartAttributeProperties,
  MapChartScalesService,
} from './map-chart-scales.service';

describe('MapChartScalesService', () => {
  let service: MapChartScalesService;
  let values: MapChartAttributeProperties[];
  const initial: MapChartAttributeProperties = {
    config: undefined,
    scale: undefined,
  };
  const properties = { config: { binType: 'none' }, scale: () => 'red' } as any;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZoneChangeDetection(), MapChartScalesService],
    });
    service = TestBed.inject(MapChartScalesService);
    values = [];
  });

  it('emits undefined properties on subscription before any update', () => {
    service.attributeProperties$.subscribe((p) => values.push(p));
    expect(values).toEqual([initial]);
    expect(service.attributeProperties()).toBe(values[0]);
  });

  it('emits every update synchronously, including unchanged values', () => {
    service.attributeProperties$.subscribe((p) => values.push(p));
    service.updateAttributeProperties(properties);
    expect(values).toEqual([initial, properties]);
    service.updateAttributeProperties(properties);
    expect(values).toEqual([initial, properties, properties]);
    expect(service.attributeProperties()).toEqual(properties);
  });

  it('replaces both properties rather than merging', () => {
    service.updateAttributeProperties(properties);
    service.updateAttributeProperties({ scale: properties.scale } as any);
    expect(service.attributeProperties()).toEqual({
      config: undefined,
      scale: properties.scale,
    });
  });

  it('emits only the current properties to a late subscriber', () => {
    service.updateAttributeProperties(properties);
    service.attributeProperties$.subscribe((p) => values.push(p));
    expect(values).toEqual([properties]);
  });

  it('emits inside the Angular zone when updated from outside it', () => {
    const inZone: boolean[] = [];
    service.updateAttributeProperties(properties);
    service.attributeProperties$.subscribe(() =>
      inZone.push(NgZone.isInAngularZone())
    );
    inZone.length = 0;
    TestBed.inject(NgZone).runOutsideAngular(() =>
      service.updateAttributeProperties(properties)
    );
    expect(inZone).toEqual([true]);
  });
});
