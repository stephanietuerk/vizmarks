import { ValueUtilities } from '../core/utilities/values';
import { CategoricalBinsBuilder } from '../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-builder';
import { resolveCategoricalBins } from '../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-spec';
import { EqualValueRangesBinsBuilder } from '../geographies/config/layers/attribute-data-layer/dimensions/equal-value-ranges-bins/equal-value-ranges-bins-builder';
import { resolveEqualValueRangesBins } from '../geographies/config/layers/attribute-data-layer/dimensions/equal-value-ranges-bins/equal-value-ranges-bins-spec';
import { MapLegendContentStub } from '../testing/stubs/map-legend-content.stub';

const categoricalConfig = resolveCategoricalBins(
  new CategoricalBinsBuilder<string>()
    .valueAccessor((d) => d)
    .range(['red', 'blue'])
    ._buildSpec(),
  ['a', 'b']
);
const quantitativeConfig = resolveEqualValueRangesBins(
  new EqualValueRangesBinsBuilder<number>()
    .valueAccessor((d) => d)
    .formatSpecifier('.0%')
    ._buildSpec(),
  [0.01, 0.02]
);

describe('the MapLegendContent abstract class', () => {
  let directive: MapLegendContentStub;

  beforeEach(() => {
    directive = new MapLegendContentStub();
  });

  describe('ngOnChanges', () => {
    beforeEach(() => {
      spyOn(directive, 'setValues');
      spyOn(directive, 'setColors');
    });
    it('calls setValues once', () => {
      directive.ngOnChanges();
      expect(directive.setValues).toHaveBeenCalledTimes(1);
    });
    it('calls setColors once', () => {
      directive.ngOnChanges();
      expect(directive.setColors).toHaveBeenCalledTimes(1);
    });
  });

  describe('setValues', () => {
    beforeEach(() => {
      spyOn(directive, 'setCategoricalValues');
      spyOn(directive, 'setQuantitativeValues');
    });
    it('calls setCategoricalValues once if binType is categorical', () => {
      directive.config = categoricalConfig;
      directive.setValues();
      expect(directive.setCategoricalValues).toHaveBeenCalledOnceWith(
        categoricalConfig
      );
    });
    it('calls setQuantitativeValues once if binType is not categorical', () => {
      directive.config = quantitativeConfig;
      directive.setValues();
      expect(directive.setQuantitativeValues).toHaveBeenCalledOnceWith(
        quantitativeConfig
      );
    });
  });

  describe('setQuantitativeValues', () => {
    let formatSpy: jasmine.Spy;
    beforeEach(() => {
      spyOn(directive, 'getNumberValues').and.returnValue([0.01, 0.02]);
      spyOn(directive, 'setQuantitativeValueSpaces');
      formatSpy = spyOn(ValueUtilities, 'd3Format').and.callThrough();
      directive.orientation = 'horizontal';
    });
    it('calls getNumberValues once', () => {
      directive.setQuantitativeValues(quantitativeConfig);
      expect(directive.getNumberValues).toHaveBeenCalledOnceWith(
        quantitativeConfig
      );
    });
    it('calls setQuantitativeValueSpaces once with the correct values if orientation is horizontal', () => {
      directive.setQuantitativeValues(quantitativeConfig);
      expect(directive.setQuantitativeValueSpaces).toHaveBeenCalledWith([
        '1%',
        '2%',
      ]);
    });
    it('calls d3Format once with the correct values if orientation is horizontal', () => {
      directive.setQuantitativeValues(quantitativeConfig);
      expect(formatSpy.calls.allArgs()).toEqual([
        [0.01, '.0%'],
        [0.02, '.0%'],
      ]);
    });
    it('calls d3Format once with the correct values if orientation is vertical', () => {
      directive.orientation = 'vertical';
      directive.setQuantitativeValues(quantitativeConfig);
      expect(formatSpy.calls.allArgs()).toEqual([
        [0.02, '.0%'],
        [0.01, '.0%'],
      ]);
    });
    it('sets values to the correct values - orientation is horizontal', () => {
      directive.setQuantitativeValues(quantitativeConfig);
      expect(directive.values).toEqual(['1%', '2%']);
    });
    it('sets values to the correct values - orientation is vertical', () => {
      directive.orientation = 'vertical';
      directive.setQuantitativeValues(quantitativeConfig);
      expect(directive.values).toEqual(['2%', '1%']);
    });
  });

  describe('setCategoricalValues', () => {
    beforeEach(() => {
      spyOn(directive, 'setCategoricalValueSpaces');
      directive.orientation = 'horizontal';
    });
    it('calls setCategoricalValueSpaces once', () => {
      directive.setCategoricalValues(categoricalConfig);
      expect(directive.setCategoricalValueSpaces).toHaveBeenCalledTimes(1);
    });
    it('sets values to the correct values - orientation is horizontal', () => {
      directive.setCategoricalValues(categoricalConfig);
      expect(directive.values).toEqual(['a', 'b']);
    });
    it('sets values to the correct values - orientation is vertical', () => {
      directive.orientation = 'vertical';
      directive.setCategoricalValues(categoricalConfig);
      expect(directive.values).toEqual(['b', 'a']);
    });
  });

  describe('setColors', () => {
    beforeEach(() => {
      directive.config = categoricalConfig;
    });
    it('should set colors to scale.range if orientation is not vertical', () => {
      directive.orientation = 'horizontal';
      directive.setColors();
      expect(directive.colors).toEqual(['red', 'blue']);
    });

    it('should reverse colors if orientation is vertical', () => {
      directive.orientation = 'vertical';
      directive.setColors();
      expect(directive.colors).toEqual(['blue', 'red']);
    });
  });

  describe('setQuantitativeValueSpaces', () => {
    beforeEach(() => {
      spyOn(directive, 'getLeftOffset').and.returnValue(10);
      directive.setQuantitativeValueSpaces(['101', '2002']);
    });
    it('sets startValueSpace to the correct value', () => {
      expect(directive.startValueSpace).toEqual(12);
    });

    it('sets endValueSpace to the correct value', () => {
      expect(directive.endValueSpace).toEqual(16);
    });

    it('sets largerValueSpace to the correct value', () => {
      expect(directive.largerValueSpace).toEqual(16);
    });

    it('calls leftOffset with the correct value', () => {
      expect(directive.getLeftOffset).toHaveBeenCalledOnceWith(['101', '2002']);
    });

    it('sets leftOffset to the correct value', () => {
      expect(directive.leftOffset).toEqual(10);
    });
  });

  describe('setCategoricalValueSpaces', () => {
    beforeEach(() => {
      directive.setCategoricalValueSpaces();
    });
    it('should set startValueSpace to 0', () => {
      expect(directive.startValueSpace).toEqual(0);
    });
    it('should set endValueSpace to 0', () => {
      expect(directive.endValueSpace).toEqual(0);
    });
    it('should set largerValueSpace to 0', () => {
      expect(directive.largerValueSpace).toEqual(0);
    });
    it('should set leftOffset to 0', () => {
      expect(directive.leftOffset).toEqual(0);
    });
  });
});
