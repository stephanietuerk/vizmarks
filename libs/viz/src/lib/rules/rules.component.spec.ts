/* eslint-disable @typescript-eslint/no-explicit-any */
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { XyChartScalesService } from '../charts/xy-chart/xy-chart-scales.service';
import { RulesLabelsBuilder } from './config/labels/rules-labels-builder';
import { RulesComponent } from './rules.component';

describe('RulesComponent', () => {
  let component: RulesComponent<any>;
  let fixture: ComponentFixture<RulesComponent<any>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [RulesComponent],
      providers: [ChartLayoutService, XyChartScalesService],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RulesComponent);
    component = fixture.componentInstance;
  });

  describe('drawMarks()', () => {
    const labels = new RulesLabelsBuilder<number>()._build(
      'horizontal',
      () => 'red'
    );
    beforeEach(() => {
      spyOn(component, 'getTransitionDuration').and.returnValue(50);
      spyOn(component, 'drawRules');
      spyOn(component, 'drawLabels');
      spyOn(component, 'chartScalesMatchConfigOrientation').and.returnValue(
        true
      );
      component.config = {
        data: [1, 2, 3],
        labels,
      } as any;
    });
    it('calls getTransitionDuration once', () => {
      component.drawMarks();
      expect(component.getTransitionDuration).toHaveBeenCalledTimes(1);
    });
    it('calls drawRules once with transitionDuration', () => {
      component.drawMarks();
      expect(component.drawRules).toHaveBeenCalledOnceWith(50);
    });
    it('calls drawLabels once with the labels and transitionDuration if there are labels', () => {
      component.drawMarks();
      expect(component.drawLabels).toHaveBeenCalledOnceWith(labels, 50);
    });
  });
});
