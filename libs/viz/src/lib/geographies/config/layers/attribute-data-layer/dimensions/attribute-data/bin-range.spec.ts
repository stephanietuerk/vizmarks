import { interpolateLab, interpolateRgb } from 'd3';
import { createBinRange } from './bin-range';

describe('createBinRange()', () => {
  it('interpolates between two values', () => {
    expect(createBinRange(['black', 'white'], 3, interpolateRgb)).toEqual([
      'rgb(0, 0, 0)',
      'rgb(128, 128, 128)',
      'rgb(255, 255, 255)',
    ]);
  });

  it('uses every value if there are more than two values and more bins than values', () => {
    expect(
      createBinRange(['white', 'black', 'red'], 5, interpolateRgb)
    ).toEqual([
      'rgb(255, 255, 255)',
      'rgb(128, 128, 128)',
      'rgb(0, 0, 0)',
      'rgb(128, 0, 0)',
      'rgb(255, 0, 0)',
    ]);
  });

  it('uses the first values if there are fewer bins than values', () => {
    expect(
      createBinRange(['white', 'black', 'red', 'blue'], 2, interpolateRgb)
    ).toEqual(['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
  });

  it('uses the interpolator', () => {
    expect(createBinRange(['black', 'white'], 3, interpolateLab)[1]).toEqual(
      'rgb(119, 119, 119)'
    );
  });

  it('repeats the value if there is only one', () => {
    expect(createBinRange(['red'], 3, interpolateLab)).toEqual([
      'red',
      'red',
      'red',
    ]);
  });
});
