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
import { PositionScaleKind } from '../../core/types/scale';
import { DataValue } from '../../core/types/values';
import {
  AxisSide,
  getAxisPlacement,
  getAxisTranslate,
  getZeroBaselineTranslate,
} from './axis-side';

type ChartScale = XyChartScales['x'];

/** A scale and the kind that its marks publish with it. */
interface ScaleOfKind {
  readonly scale: ChartScale;
  readonly kind: PositionScaleKind;
}

/** A chart 100 wide from x = 30 and 80 tall from y = 20. A y range runs from bottom to top. */
function chartScales(
  x: ScaleOfKind = {
    scale: scaleLinear([0, 1], [30, 130]),
    kind: 'quantitative',
  },
  y: ScaleOfKind = {
    scale: scaleLinear([0, 1], [100, 20]),
    kind: 'quantitative',
  }
): XyChartScales {
  return {
    x: x.scale,
    y: y.scale,
    kinds: { x: x.kind, y: y.kind },
    useTransition: false,
  };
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
  const dates = [new Date('1960-01-01'), new Date('1980-01-01')];

  describe('for an x axis', () => {
    function translate(
      y: ScaleOfKind,
      side: AxisSide = 'bottom'
    ): string | null {
      return getZeroBaselineTranslate(side, chartScales(undefined, y));
    }

    it('moves the line to zero if the y axis has numbers on both sides of zero', () => {
      const y: ScaleOfKind = {
        scale: scaleLinear([-1, 1], [100, 20]),
        kind: 'quantitative',
      };
      expect(translate(y)).toBe('translate(0, -40)');
      expect(translate(y, 'top')).toBe('translate(0, 40)');
    });
    it('returns null if the y axis has numbers on one side of zero', () => {
      expect(
        translate({
          scale: scaleLinear([1, 2], [100, 20]),
          kind: 'quantitative',
        })
      ).toBeNull();
    });
    it('returns null if the y axis has dates on both sides of 1970', () => {
      expect(
        translate({ scale: scaleUtc(dates, [100, 20]), kind: 'date' })
      ).toBeNull();
    });
    it('returns null if the y axis is categorical with two numbers on both sides of zero', () => {
      expect(
        translate({
          scale: scaleBand<DataValue>([-1, 1], [100, 20]),
          kind: 'categorical',
        })
      ).toBeNull();
      expect(
        translate({
          scale: scalePoint<DataValue>([-1, 1], [100, 20]),
          kind: 'categorical',
        })
      ).toBeNull();
    });
    it('reads the kind that the marks published, not the scale', () => {
      const scale = scaleLinear([-1, 1], [100, 20]);
      expect(translate({ scale, kind: 'date' })).toBeNull();
      expect(translate({ scale, kind: 'categorical' })).toBeNull();
    });
  });

  describe('for a y axis', () => {
    function translate(x: ScaleOfKind, side: AxisSide = 'left'): string | null {
      return getZeroBaselineTranslate(side, chartScales(x));
    }

    it('moves the line to zero if the x axis has numbers on both sides of zero', () => {
      const x: ScaleOfKind = {
        scale: scaleLinear([-1, 1], [30, 130]),
        kind: 'quantitative',
      };
      expect(translate(x)).toBe('translate(50, 0)');
      expect(translate(x, 'right')).toBe('translate(-50, 0)');
    });
    it('returns null if the x axis has numbers on one side of zero', () => {
      expect(
        translate({
          scale: scaleLinear([1, 2], [30, 130]),
          kind: 'quantitative',
        })
      ).toBeNull();
    });
    it('returns null if the x axis has dates on both sides of 1970', () => {
      expect(
        translate({ scale: scaleUtc(dates, [30, 130]), kind: 'date' })
      ).toBeNull();
    });
    it('returns null if the x axis is categorical with two numbers on both sides of zero', () => {
      expect(
        translate({
          scale: scaleBand<DataValue>([-1, 1], [30, 130]),
          kind: 'categorical',
        })
      ).toBeNull();
      expect(
        translate({
          scale: scalePoint<DataValue>([-1, 1], [30, 130]),
          kind: 'categorical',
        })
      ).toBeNull();
    });
    it('reads the kind that the marks published, not the scale', () => {
      const scale = scaleLinear([-1, 1], [30, 130]);
      expect(translate({ scale, kind: 'date' })).toBeNull();
      expect(translate({ scale, kind: 'categorical' })).toBeNull();
    });
  });
});
