import {
  axisBottom,
  axisLeft,
  axisRight,
  axisTop,
  scaleBand,
  scaleLinear,
  scalePoint,
  scaleUtc,
} from 'd3';
import { XyChartScales } from '../../charts/xy-chart/xy-chart-scales.service';
import { DataValue } from '../../core/types/values';
import {
  AxisSide,
  getAxisPlacement,
  getAxisTranslate,
  getZeroBaselineTranslate,
} from './axis-side';

type ChartScale = XyChartScales['x'];

/** A chart 100 wide from x = 30 and 80 tall from y = 20. A y range runs from bottom to top. */
function chartScales(
  x: ChartScale = scaleLinear([0, 1], [30, 130]),
  y: ChartScale = scaleLinear([0, 1], [100, 20])
): XyChartScales {
  return { x, y, useTransition: false };
}

describe('getAxisPlacement', () => {
  const axisFunctions = {
    top: axisTop,
    bottom: axisBottom,
    left: axisLeft,
    right: axisRight,
  } as const;

  (Object.keys(axisFunctions) as AxisSide[]).forEach((side) => {
    it(`makes the axis of the ${side} side with D3's function for that side`, () => {
      expect(getAxisPlacement(side).createAxis).toBe(axisFunctions[side]);
    });
  });

  it('shows the x scale on an x axis and the y scale on a y axis', () => {
    expect(getAxisPlacement('top').dimension).toBe('x');
    expect(getAxisPlacement('bottom').dimension).toBe('x');
    expect(getAxisPlacement('left').dimension).toBe('y');
    expect(getAxisPlacement('right').dimension).toBe('y');
  });
});

describe('getAxisTranslate', () => {
  it('puts a top axis at the top of the y range', () => {
    expect(getAxisTranslate('top', chartScales())).toBe('translate(0, 20)');
  });
  it('puts a bottom axis at the bottom of the y range', () => {
    expect(getAxisTranslate('bottom', chartScales())).toBe('translate(0, 100)');
  });
  it('puts a left axis at the start of the x range', () => {
    expect(getAxisTranslate('left', chartScales())).toBe('translate(30, 0)');
  });
  it('puts a right axis at the end of the x range', () => {
    expect(getAxisTranslate('right', chartScales())).toBe('translate(130, 0)');
  });
});

describe('getZeroBaselineTranslate', () => {
  describe('for an x axis', () => {
    function translate(
      y: ChartScale,
      side: AxisSide = 'bottom'
    ): string | null {
      return getZeroBaselineTranslate(side, chartScales(undefined, y));
    }

    it('moves the line to zero if the y axis has numbers on both sides of zero', () => {
      const y = scaleLinear([-1, 1], [100, 20]);
      expect(translate(y)).toBe('translate(0, -40)');
      expect(translate(y, 'top')).toBe('translate(0, 40)');
    });
    it('returns null if the y axis has numbers on one side of zero', () => {
      expect(translate(scaleLinear([1, 2], [100, 20]))).toBeNull();
    });
    it('returns null if the y axis has dates on both sides of 1970', () => {
      const domain = [new Date('1960-01-01'), new Date('1980-01-01')];
      expect(translate(scaleUtc(domain, [100, 20]))).toBeNull();
    });
    it('returns null if the y axis is ordinal with two numbers on both sides of zero', () => {
      expect(translate(scaleBand<DataValue>([-1, 1], [100, 20]))).toBeNull();
      expect(translate(scalePoint<DataValue>([-1, 1], [100, 20]))).toBeNull();
    });
  });

  describe('for a y axis', () => {
    function translate(x: ChartScale, side: AxisSide = 'left'): string | null {
      return getZeroBaselineTranslate(side, chartScales(x));
    }

    it('moves the line to zero if the x axis has numbers on both sides of zero', () => {
      const x = scaleLinear([-1, 1], [30, 130]);
      expect(translate(x)).toBe('translate(50, 0)');
      expect(translate(x, 'right')).toBe('translate(-50, 0)');
    });
    it('returns null if the x axis has numbers on one side of zero', () => {
      expect(translate(scaleLinear([1, 2], [30, 130]))).toBeNull();
    });
    it('returns null if the x axis has dates on both sides of 1970', () => {
      const domain = [new Date('1960-01-01'), new Date('1980-01-01')];
      expect(translate(scaleUtc(domain, [30, 130]))).toBeNull();
    });
    it('returns null if the x axis is ordinal with two numbers on both sides of zero', () => {
      expect(translate(scaleBand<DataValue>([-1, 1], [30, 130]))).toBeNull();
      expect(translate(scalePoint<DataValue>([-1, 1], [30, 130]))).toBeNull();
    });
  });
});
