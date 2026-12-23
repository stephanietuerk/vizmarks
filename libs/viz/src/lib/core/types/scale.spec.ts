import {
  scaleBand,
  scaleLinear,
  scaleOrdinal,
  scalePoint,
  scaleQuantile,
  scaleQuantize,
  scaleThreshold,
  scaleUtc,
} from 'd3';
import { XyChartScales } from '../../charts/xy-chart/xy-chart-scales.service';
import {
  getBandwidth,
  getInvertExtent,
  hasBandwidth,
  requirePosition,
} from './scale';

describe('hasBandwidth()', () => {
  it('is true for band and point scales', () => {
    expect(hasBandwidth(scaleBand(['a'], [0, 100]))).toBeTrue();
    expect(hasBandwidth(scalePoint(['a'], [0, 100]))).toBeTrue();
  });

  it('is false for continuous and time scales', () => {
    expect(hasBandwidth(scaleLinear([0, 1], [0, 100]))).toBeFalse();
    expect(
      hasBandwidth(scaleUtc([new Date(0), new Date(1)], [0, 100]))
    ).toBeFalse();
  });
});

describe('getBandwidth()', () => {
  it('returns the bandwidth of a band scale', () => {
    const scale = scaleBand(['a', 'b'], [0, 100]);
    expect(getBandwidth(scale)).toEqual(50);
  });

  it('returns 0 for a point scale', () => {
    const scale = scalePoint(['a', 'b'], [0, 100]);
    expect(getBandwidth(scale)).toEqual(0);
  });

  it('throws an error that names a band scale if given a linear scale', () => {
    const scale = scaleLinear([0, 1], [0, 100]);
    expect(() => getBandwidth(scale)).toThrowError(/Expected a band scale/);
  });

  it('throws an error that names a band scale if given a time scale', () => {
    const scale = scaleUtc([new Date(0), new Date(1)], [0, 100]);
    expect(() => getBandwidth(scale)).toThrowError(/Expected a band scale/);
  });
});

describe('requirePosition()', () => {
  it('returns the position of a value', () => {
    expect(requirePosition(scaleBand(['a', 'b'], [0, 100]), 'b', 'Bars')).toBe(
      50
    );
  });

  it('returns a position of 0', () => {
    expect(requirePosition(scaleLinear([0, 1], [0, 100]), 0, 'Bars')).toBe(0);
  });

  it('throws an error that names the marks component and the value if the scale has no position for it', () => {
    const scale = scaleBand(['a', 'b'], [0, 100]);
    expect(() => requirePosition(scale, 'c', 'Bars')).toThrowError(
      /^Bars: .* no position for "c"/
    );
  });

  it('throws an error that names the marks component if given a missing value and a continuous scale', () => {
    const dates = [new Date(0), new Date(1)];
    [null, undefined].forEach((missing) => {
      const scales: XyChartScales['x'][] = [
        scaleLinear([0, 1], [0, 100]),
        scaleUtc(dates, [0, 100]),
      ];
      scales.forEach((scale) => {
        expect(() => requirePosition(scale, missing, 'Lines')).toThrowError(
          /^Lines: .* has no value to position/
        );
      });
    });
  });

  it('throws if given a missing value and a continuous scale whose unknown is a position', () => {
    const scale: XyChartScales['x'] = scaleLinear([0, 1], [0, 100]).unknown(50);
    expect(() => requirePosition(scale, null, 'Lines')).toThrowError(
      /^Lines: .* has no value to position/
    );
  });

  it('returns the position of a missing value that is in the domain of a band scale', () => {
    // @ts-expect-error D3's types do not allow null in the domain of a band scale.
    const scale: XyChartScales['x'] = scaleBand(['a', null], [0, 100]);
    expect(requirePosition(scale, null, 'Bars')).toBe(50);
  });

  it('throws if given a missing value that is not in the domain of a band scale', () => {
    const scale: XyChartScales['x'] = scaleBand(['a', 'b'], [0, 100]);
    expect(() => requirePosition(scale, null, 'Bars')).toThrowError(
      /^Bars: .* no position for "null"/
    );
  });
});

describe('getInvertExtent()', () => {
  it('returns the extent of a range value for a quantize scale', () => {
    const scale = scaleQuantize([0, 10], ['red', 'blue']);
    expect(getInvertExtent(scale, 'blue')).toEqual([5, 10]);
  });

  it('returns the extent of a range value for a quantile scale', () => {
    const scale = scaleQuantile([0, 2, 4, 6], ['red', 'blue']);
    expect(getInvertExtent(scale, 'red')).toEqual([0, 3]);
  });

  it('returns an extent with an undefined bound for the first range value of a threshold scale', () => {
    const scale = scaleThreshold([5], ['red', 'blue']);
    expect(getInvertExtent(scale, 'red')).toEqual([undefined, 5]);
  });

  it('throws an error that names the expected scales if given a linear scale', () => {
    const scale = scaleLinear([0, 1], ['red', 'blue']);
    expect(() => getInvertExtent(scale, 'red')).toThrowError(
      /Expected a quantize, quantile or threshold scale/
    );
  });

  it('throws an error that names the expected scales if given an ordinal scale', () => {
    const scale = scaleOrdinal(['a', 'b'], ['red', 'blue']);
    expect(() => getInvertExtent(scale, 'red')).toThrowError(
      /Expected a quantize, quantile or threshold scale/
    );
  });
});
