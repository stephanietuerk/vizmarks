/**
 * Classes that axes put on the elements they draw. Users can style the axes with them.
 *
 * The host element's `vic-axis` class and the selectors in each component's styles are
 *  written out in their decorators, which Angular reads at compile time.
 */
export const AXIS_CLASS = {
  /** The `<g>` that D3 draws the axis into. */
  axisGroup: 'vic-axis-group',
  /** The `<g>` that holds the grid. */
  gridGroup: 'vic-grid-group',
  /** Each tick of the grid, beside D3's own `tick` class. */
  gridLine: 'vic-grid-line',
  /** The axis label's `<text>`. The axis finds its label again by this class. */
  label: 'vic-axis-label',
} as const;
