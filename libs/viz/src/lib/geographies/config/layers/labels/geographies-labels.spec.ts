import {
  getGeographyLabelColor,
  getGeographyLabelFontWeight,
} from './geographies-labels';

const color = { default: 'black', contrastAlternative: 'white' };
const fontWeight = { default: 700, contrastAlternative: 400 };

describe('getGeographyLabelColor()', () => {
  it('returns a color given as a string', () => {
    expect(getGeographyLabelColor('red', 'black')).toBe('red');
  });
  it('returns the color with the higher contrast to the fill', () => {
    expect(getGeographyLabelColor(color, 'lightyellow')).toBe('black');
    expect(getGeographyLabelColor(color, 'navy')).toBe('white');
  });
  it('returns the pattern color for a pattern fill, or the default color if there is none', () => {
    expect(
      getGeographyLabelColor({ ...color, pattern: 'lime' }, 'url(#dots)')
    ).toBe('lime');
    expect(getGeographyLabelColor(color, 'url(#dots)')).toBe('black');
  });
});

describe('getGeographyLabelFontWeight()', () => {
  it('returns a font weight that is not an object', () => {
    expect(getGeographyLabelFontWeight(500, color, 'navy')).toBe(500);
  });
  it('returns the font weight that goes with the color of the label', () => {
    expect(getGeographyLabelFontWeight(fontWeight, color, 'lightyellow')).toBe(
      700
    );
    expect(getGeographyLabelFontWeight(fontWeight, color, 'navy')).toBe(400);
  });
  it('returns the default font weight if there is one color', () => {
    expect(getGeographyLabelFontWeight(fontWeight, 'white', 'navy')).toBe(700);
  });
  it('returns the pattern font weight for a pattern fill, or the default if there is none', () => {
    expect(
      getGeographyLabelFontWeight(
        { ...fontWeight, pattern: 100 },
        color,
        'url(#dots)'
      )
    ).toBe(100);
    expect(getGeographyLabelFontWeight(fontWeight, color, 'url(#dots)')).toBe(
      700
    );
  });
});
