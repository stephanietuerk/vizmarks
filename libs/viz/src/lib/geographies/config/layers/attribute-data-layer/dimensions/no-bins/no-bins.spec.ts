/* eslint-disable @typescript-eslint/no-explicit-any */
import { interpolateLab, interpolateRgb, scaleSqrt } from 'd3';
import { NoBinsAttributeDataDimension } from './no-bins';
import { NoBinsAttributeDataDimensionBuilder } from './no-bins-builder';

describe('VicNoBinsAttributeDataDimension', () => {
  let dimension: NoBinsAttributeDataDimension<any>;
  beforeEach(() => {
    dimension = new NoBinsAttributeDataDimensionBuilder<any>()
      .valueAccessor((d) => d)
      ._build();
  });

  describe('setPropertiesFromData', () => {
    beforeEach(() => {
      spyOn(dimension as any, 'setDomain');
    });
    it('calls setDomain once', () => {
      dimension.setPropertiesFromData([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect((dimension as any).setDomain).toHaveBeenCalledOnceWith([
        1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
    });
  });

  describe('setDomain', () => {
    it('sets the domain to the users value if it exists', () => {
      dimension = new NoBinsAttributeDataDimensionBuilder<any>()
        .valueAccessor((d) => d)
        .domain([0, 5])
        ._build();
      (dimension as any).setDomain([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect((dimension as any).domain).toEqual([0, 5]);
    });
    it('sets the domain to values if there is no user provided domain', () => {
      dimension = new NoBinsAttributeDataDimensionBuilder<any>()
        .valueAccessor((d) => d)
        ._build();
      (dimension as any).setDomain([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect((dimension as any).domain).toEqual([1, 9]);
    });
  });

  describe('integration: getScale', () => {
    function getScale(builder: NoBinsAttributeDataDimensionBuilder<any>) {
      dimension = builder
        .valueAccessor((d) => d)
        .range(['black', 'white'])
        .nullColor('red')
        ._build();
      dimension.setPropertiesFromData([0, 100]);
      return dimension.getScale();
    }
    it('maps the domain to the range with a linear scale by default', () => {
      const scale = getScale(new NoBinsAttributeDataDimensionBuilder<any>());
      expect(scale(0)).toEqual('rgb(0, 0, 0)');
      expect(scale(20)).toEqual(interpolateLab('black', 'white')(0.2));
      expect(scale(100)).toEqual('rgb(255, 255, 255)');
      expect(scale(undefined)).toEqual('red');
    });
    it('creates the scale with the user-provided function', () => {
      const scale = getScale(
        new NoBinsAttributeDataDimensionBuilder<any>().scale(scaleSqrt)
      );
      expect(scale(4)).toEqual(interpolateLab('black', 'white')(0.2));
    });
    it('interpolates the range with interpolateLab by default', () => {
      const scale = getScale(new NoBinsAttributeDataDimensionBuilder<any>());
      expect(scale(50)).toEqual('rgb(119, 119, 119)');
    });
    it('interpolates the range with the user-provided interpolator', () => {
      const scale = getScale(
        new NoBinsAttributeDataDimensionBuilder<any>().interpolator(
          interpolateRgb
        )
      );
      expect(scale(50)).toEqual('rgb(128, 128, 128)');
    });
  });
});
