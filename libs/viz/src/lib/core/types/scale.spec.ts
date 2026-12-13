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
import { getBandwidth, getInvertExtent, requirePosition } from './scale';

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

  it('throws an error that names the mark and the value if the scale has no position for it', () => {
    const scale = scaleBand(['a', 'b'], [0, 100]);
    expect(() => requirePosition(scale, 'c', 'Bars')).toThrowError(
      /^Bars: .* no position for "c"/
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
