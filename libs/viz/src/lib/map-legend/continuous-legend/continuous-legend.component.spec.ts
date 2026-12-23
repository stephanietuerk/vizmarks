import { ComponentFixture, TestBed } from '@angular/core/testing';
import { interpolateLab, interpolateRgb, scaleLinear, scaleSqrt } from 'd3';
import { NoBinsAttributeDataDimensionBuilder } from '../../geographies/config/layers/attribute-data-layer/dimensions/no-bins/no-bins-builder';
import { resolveNoBins } from '../../geographies/config/layers/attribute-data-layer/dimensions/no-bins/no-bins-spec';
import { ContinuousLegendComponent } from './continuous-legend.component';
import { getDefined } from '../../testing/get-defined';

describe('ContinuousLegendComponent', () => {
  let component: ContinuousLegendComponent;
  let fixture: ComponentFixture<ContinuousLegendComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContinuousLegendComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ContinuousLegendComponent);
    component = fixture.componentInstance;
  });

  describe('ngOnChanges', () => {
    beforeEach(() => {
      spyOn(component, 'setValues');
      spyOn(component, 'setColors');
      spyOn(component, 'drawLinearGradient');
    });

    it('calls setValues once', () => {
      component.ngOnChanges();
      expect(component.setValues).toHaveBeenCalledTimes(1);
    });

    it('calls setColors once', () => {
      component.ngOnChanges();
      expect(component.setColors).toHaveBeenCalledTimes(1);
    });

    it('calls drawLinearGradient once', () => {
      component.ngOnChanges();
      expect(component.drawLinearGradient).toHaveBeenCalledTimes(1);
    });
  });

  describe('integration: drawLinearGradient', () => {
    function getMiddlePixel(
      orientation: 'horizontal' | 'vertical',
      interpolator: typeof interpolateLab,
      scale: typeof scaleLinear | typeof scaleSqrt = scaleLinear
    ): number[] {
      component.config = resolveNoBins(
        new NoBinsAttributeDataDimensionBuilder<number>()
          .valueAccessor((d) => d)
          .range(['black', 'white'])
          .interpolator(interpolator)
          .scale(scale)
          ._build(),
        [0, 100]
      );
      component.orientation = orientation;
      component.width = 200;
      component.height = 200;
      component.ngOnChanges();
      const canvas = component.canvasRef.nativeElement;
      const { data } = getDefined(canvas.getContext('2d')).getImageData(
        Math.floor(canvas.width / 2),
        Math.floor(canvas.height / 2),
        1,
        1
      );
      return Array.from(data.slice(0, 3));
    }
    (['horizontal', 'vertical'] as const).forEach((orientation) => {
      it(`draws the ${orientation} gradient with the interpolator of the config`, () => {
        // Halfway from black to white is about 119 in Lab and 128 in RGB.
        getMiddlePixel(orientation, interpolateLab).forEach((channel) =>
          expect(Math.abs(channel - 119)).toBeLessThan(4)
        );
        getMiddlePixel(orientation, interpolateRgb).forEach((channel) =>
          expect(Math.abs(channel - 128)).toBeLessThan(4)
        );
      });
      it(`draws the ${orientation} gradient with the scale of the config`, () => {
        // The square root scale maps the middle of the domain to about 0.71 of the range.
        getMiddlePixel(orientation, interpolateRgb, scaleSqrt).forEach(
          (channel) => expect(Math.abs(channel - 180)).toBeLessThan(4)
        );
      });
    });
  });

  describe('getLeftOffset', () => {
    beforeEach(() => {
      component.orientation = 'horizontal';
      component.largerValueSpace = 100;
      component.startValueSpace = 50;
    });

    it('returns the correct value if orientation is horizontal', () => {
      const result = component.getLeftOffset();
      expect(result).toEqual(-50);
    });

    it('returns 0 if orientation is vertical', () => {
      component.orientation = 'vertical';
      const result = component.getLeftOffset();
      expect(result).toEqual(0);
    });
  });
});
