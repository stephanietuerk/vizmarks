/* eslint-disable  @typescript-eslint/no-explicit-any */
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { MapChartScalesService } from '../charts/map-chart/map-chart-scales.service';
import { ChartInteractionService } from '../interaction/chart-interaction.service';
import { chartPointerListenerProvider } from '../interaction/chart-pointer-listener';
import { VicGeographiesConfigBuilder } from './config/geographies-builder';
import { GeographiesComponent } from './geographies.component';
import { getDefined } from '../testing/get-defined';

type Datum = { value: number; state: string };

describe('GeographiesComponent', () => {
  let component: GeographiesComponent<any, any, any>;
  let fixture: ComponentFixture<GeographiesComponent<any, any, any>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [GeographiesComponent],
      providers: [
        ChartInteractionService,
        ChartLayoutService,
        MapChartScalesService,
        chartPointerListenerProvider,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GeographiesComponent);
    component = fixture.componentInstance;
  });

  describe('initFromConfig()', () => {
    beforeEach(() => {
      spyOn(component, 'setChartScalesFromRanges');
      spyOn(component, 'updateChartAttributeProperties');
      component.config = new VicGeographiesConfigBuilder<
        Datum,
        { name: string }
      >()
        .boundary('boundary' as any)
        .featureIndexAccessor((d) => d.properties.name)
        .attributeDataLayer((layer) =>
          layer
            .equalValueRangesBins((dimension) =>
              dimension.valueAccessor((d) => d.value).numBins(5)
            )
            .geographies([])
            .geographyIndexAccessor((d) => d.state)
            .data([
              { value: 1, state: 'AL' },
              { value: 2, state: 'AK' },
              { value: 3, state: 'AZ' },
              { value: 4, state: 'CA' },
              { value: 5, state: 'CO' },
              { value: 6, state: 'CO' },
            ])
        )
        .getConfig();
    });
    it('calls setChartScalesFromRanges once', () => {
      component.initFromConfig();
      expect(component.setChartScalesFromRanges).toHaveBeenCalledTimes(1);
    });
    it('calls updateChartAttributeProperties once', () => {
      component.initFromConfig();
      expect(component.updateChartAttributeProperties).toHaveBeenCalledTimes(1);
    });
  });

  describe('setChartScalesFromRanges()', () => {
    beforeEach(() => {
      spyOn(component, 'setProjection');
      spyOn(component, 'setPath');
    });
    it('calls setProjection once', () => {
      component.setChartScalesFromRanges();
      expect(component.setProjection).toHaveBeenCalledTimes(1);
    });
    it('calls setPath once', () => {
      component.setChartScalesFromRanges();
      expect(component.setPath).toHaveBeenCalledTimes(1);
    });
  });

  describe('updateChartAttributeProperties', () => {
    beforeEach(() => {
      spyOn(TestBed.inject(MapChartScalesService), 'updateAttributeProperties');
      component.config = new VicGeographiesConfigBuilder<
        Datum,
        { name: string }
      >()
        .boundary('boundary' as any)
        .featureIndexAccessor((d) => d.properties.name)
        .attributeDataLayer((layer) =>
          layer
            .equalValueRangesBins((dimension) =>
              dimension
                .valueAccessor((d) => d.value)
                .numBins(5)
                .nullColor('red')
            )
            .geographies([])
            .geographyIndexAccessor((d) => d.state)
            .data([
              { value: 1, state: 'AL' },
              { value: 2, state: 'AK' },
              { value: 3, state: 'AZ' },
              { value: 4, state: 'CA' },
              { value: 5, state: 'CO' },
              { value: 6, state: 'CO' },
            ])
        )
        .getConfig();
    });
    it('calls updateAttributeProperties once with the correct value', () => {
      component.updateChartAttributeProperties();
      expect(
        TestBed.inject(MapChartScalesService).updateAttributeProperties
      ).toHaveBeenCalledOnceWith({
        scale: getDefined(component.config.attributeDataLayer)
          .attributeDimension.scale,
        config: getDefined(component.config.attributeDataLayer)
          .attributeDimension,
      });
    });
  });

  describe('drawMarks', () => {
    beforeEach(() => {
      spyOn(component, 'drawMap');
      spyOn(component, 'updateGeographyElements');
      TestBed.inject(ChartLayoutService).setConfig(
        new VicChartConfigBuilder().transitionDuration(200).getConfig()
      );
    });
    it('calls drawMap with the correct value', () => {
      component.drawMarks();
      expect(component.drawMap).toHaveBeenCalledWith(200);
    });
    it('calls updateGeographyElements with the correct value', () => {
      component.drawMarks();
      expect(component.updateGeographyElements).toHaveBeenCalledTimes(1);
    });
  });
});
