export interface BarsDimensions {
  x: 'categorical' | 'quantitative';
  y: 'categorical' | 'quantitative';
  categorical: 'x' | 'y';
  quantitative: 'x' | 'y';
  quantitativeDimension: 'width' | 'height';
  isHorizontal: boolean;
  isVertical: boolean;
}

export const HORIZONTAL_BARS_DIMENSIONS: BarsDimensions = {
  x: 'quantitative',
  y: 'categorical',
  categorical: 'y',
  quantitative: 'x',
  quantitativeDimension: 'width',
  isHorizontal: true,
  isVertical: false,
};

export const VERTICAL_BARS_DIMENSIONS: BarsDimensions = {
  x: 'categorical',
  y: 'quantitative',
  categorical: 'x',
  quantitative: 'y',
  quantitativeDimension: 'height',
  isHorizontal: false,
  isVertical: true,
};
