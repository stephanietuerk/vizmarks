import { ComponentFixture, TestBed } from '@angular/core/testing';
import { scaleLinear } from 'd3';
import { CategoricalBinsBuilder } from '../../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-builder';
import { resolveCategoricalBins } from '../../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-spec';
import { CustomBreaksBinsAttributeDataDimensionBuilder } from '../../geographies/config/layers/attribute-data-layer/dimensions/custom-breaks/custom-breaks-bins-builder';
import { resolveCustomBreaksBins } from '../../geographies/config/layers/attribute-data-layer/dimensions/custom-breaks/custom-breaks-bins-spec';
import { EqualValueRangesBinsBuilder } from '../../geographies/config/layers/attribute-data-layer/dimensions/equal-value-ranges-bins/equal-value-ranges-bins-builder';
import { resolveEqualValueRangesBins } from '../../geographies/config/layers/attribute-data-layer/dimensions/equal-value-ranges-bins/equal-value-ranges-bins-spec';
import { DiscontinuousLegendComponent } from './discontinuous-legend.component';

function getEqualValueRangesBuilder(): EqualValueRangesBinsBuilder<number> {
  return new EqualValueRangesBinsBuilder<number>()
    .valueAccessor((d) => d)
    .range(['white', 'gray', 'black']);
}

describe('DiscontinuousLegendComponent', () => {
  let component: DiscontinuousLegendComponent;
  let fixture: ComponentFixture<DiscontinuousLegendComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DiscontinuousLegendComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DiscontinuousLegendComponent);
    component = fixture.componentInstance;
  });

  describe('setValues', () => {
    beforeEach(() => {
      component.orientation = 'horizontal';
    });
    it('integration: sets the domain of the config as values if binType is categorical', () => {
      component.config = resolveCategoricalBins(
        new CategoricalBinsBuilder<string>()
          .valueAccessor((d) => d)
          .domain(['one', 'two', 'three'])
          ._buildSpec(),
        []
      );
      component.setValues();
      expect(component.values).toEqual(['one', 'two', 'three']);
    });
  });

  describe('getNumberValues', () => {
    it('integration: returns breakValues if binType is customBreaks', () => {
      const config = resolveCustomBreaksBins(
        new CustomBreaksBinsAttributeDataDimensionBuilder<number>()
          .valueAccessor((d) => d)
          .breakValues([1, 2, 3])
          ._buildSpec(),
        []
      );
      expect(component.getNumberValues(config)).toEqual([1, 2, 3]);
    });
    it('integration: returns the limits of the bins if binType is equalValueRanges', () => {
      const config = resolveEqualValueRangesBins(
        getEqualValueRangesBuilder()._buildSpec(),
        [0, 99]
      );
      expect(component.getNumberValues(config)).toEqual([0, 33, 66, 99]);
    });
    it('integration: throws an error that names the expected scales if the scale does not have extents', () => {
      const config = {
        ...resolveEqualValueRangesBins(
          getEqualValueRangesBuilder()._buildSpec(),
          [0, 99]
        ),
        scale: scaleLinear([0, 99], ['white', 'black']),
      };
      expect(() => component.getNumberValues(config)).toThrowError(
        /Expected a quantize, quantile or threshold scale/
      );
    });
  });

  describe('getLeftOffset', () => {
    beforeEach(() => {
      component.width = 200;
      component.largerValueSpace = 40;
      component.startValueSpace = 20;
      component.orientation = 'horizontal';
    });

    describe('if orientation is horizontal', () => {
      it('integration: returns the correct value if colorHalfWidth is larger than largerValueSpace', () => {
        const result = component.getLeftOffset(['1', '2']);
        expect(result).toEqual(-30);
      });

      it('integration: returns the correct value if colorHalfWidth is smaller than largerValueSpace', () => {
        const result = component.getLeftOffset(['1', '2', '3', '4']);
        expect(result).toEqual(-20);
      });
    });

    it('returns 0 if orientation is vertical', () => {
      component.orientation = 'vertical';
      const result = component.getLeftOffset(['1', '2']);
      expect(result).toEqual(0);
    });
  });
});
