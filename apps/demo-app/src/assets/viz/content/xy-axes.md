# XY Axes

## Overview

Viz Components provides a number of axis components that allow you add visual axes, ticks, and axis
labels to charts that have x and y dimensions. Each axis shows one kind of data, which must match
the kind of the dimension that it shows: ordinal, quantitative, or date. An ordinal axis shows
discrete values, such as names, in the order of the dimension's domain. Because a position always
puts values in a sequence, discrete values on an axis are ordinal, not merely categorical. A
quantitative axis shows numbers, and a date axis shows `Date` values.

An axis whose kind does not match its dimension, such as a quantitative axis on a dimension of
dates, is not drawn, and the library throws an error that names the axis to use.

```custom-angular
small axis examples
```

## Configuration

There are six builders for the axes components, one for each permutation of chart dimension (x or y)
and kind of data in the dimension (ordinal, quantitative or date):

| Kind of data | x axis builder and component                                   | y axis builder and component                                   |
| ------------ | -------------------------------------------------------------- | -------------------------------------------------------------- |
| Ordinal      | `VicXOrdinalAxisConfigBuilder`, `vic-x-ordinal-axis`           | `VicYOrdinalAxisConfigBuilder`, `vic-y-ordinal-axis`           |
| Quantitative | `VicXQuantitativeAxisConfigBuilder`, `vic-x-quantitative-axis` | `VicYQuantitativeAxisConfigBuilder`, `vic-y-quantitative-axis` |
| Date         | `VicXDateAxisConfigBuilder`, `vic-x-date-axis`                 | `VicYDateAxisConfigBuilder`, `vic-y-date-axis`                 |

The ordinal builders take one generic type, the type of the tick value: `string`, `number`, or
`Date`. The quantitative builders take an optional generic type, which defaults to `number`. The
date builders take no generic type, because their ticks are always `Date` values.

A dimension of dates, such as one made with `xDate` on the lines builder, is shown with a date axis:

```ts
// example: an x axis of years, below the lines of a chart of dates.
this.xDateAxis.ticks((ticks) => ticks.format('%Y')).getConfig();
```

```html
<svg:g vic-x-date-axis [config]="xAxisConfig"></svg:g>
```

If you do not set a tick format on a date axis, D3 chooses the format of each label from the
interval between the ticks, so that ticks a year apart read `1970` and ticks a month apart read
`February`.

**Required imports from vizmarks**

```ts
import { VicXQuantitativeAxisConfigBuilder } from 'vizmarks';
...
@Component({
  ...
  imports: [
    VicChartModule,
    VicXyAxisModule,
    ...
  ],
  ...
  providers: [
    VicXQuantitativeAxisConfigBuilder
    ...
  ]
})
constructor(private xAxis: VicXQuantitativeConfigBuilder<number>) {}
```

### Required Methods

There are no required methods for any of the axis builders.

### Optional Methods

```builder-method
name: baseline
description: Specifies the configuration for the axis baseline. The baseline is the line that typically runs along the edge of the chart, from which tick marks and labels are drawn.
params:
  - name: baseline
    type: '((baseline: BaselineBuilder) => void) | null'
    description:
      - 'A function that specifies properties for the baseline, or `null` to unset the baseline.'
      - 'If called with no argument, the default values of the baseline will be used.'
```

```builder-method
name: 'class'
description: 'Sets a class that is applied to the top-level `SVGGElement` of the axis.'
params:
  - name: value
    type: string | null
    description:
      - 'A string value for the `class` attribute of the `SVGGElement`.'
      - 'If not called or called with null, no class will be applied.'
```

```builder-method
name: grid
description: Specifies the configuration of grid lines for the axis. Grid lines are the lines that run perpendicular to the axis and intersect with tick marks.
params:
  - name: grid
    type: '((grid: GridBuilder) => void) | null'
    description:
      - A callback that specifies properties for the grid lines, or `null` to unset the grid.
      - If called with no argument, the default values of the grid will be used.
```

```builder-method
name: label
description: Specifies properties for an axis label.
params:
  - name: label
    type: '((label: AxisLabelBuilder) => void) | null'
    description: A callback that specifies properties for an axis label, or `null` to unset the label.
```

```builder-method
name: mixBlendMode
description: Sets the mix-blend-mode for the svg. If not called, the default mix-blend-mode is `normal`.
params:
  - name: mixBlendMode
    type: string | null
    description: A string value for the `mix-blend-mode` attribute of the `SVGElement`.
```

```builder-method
name: side
description: Specifies the location of the axis on the chart. Valid values are specific to the axis type.
params:
  - name: value
    type: "'top' | 'bottom' or 'left' | 'right'"
    description:
      - 'The side of the chart where the axis will be placed.'
      - 'If the axis is an X axis, the valid values are `top` and `bottom`, and the default value is `bottom`.'
      - 'If the axis is a Y axis, the valid values are `left` and `right`, and the default value is `left`.'
      - 'If not called, the default value is used.'
```

```builder-method
name: ticks
description: Specifies the configuration for the axis ticks.
params:
  - name: ticks
    type: '((ticks: TicksBuilder) => void) | null'
    description:
      - 'A function that specifies properties for the ticks, or `null` to unset the ticks.'
      - 'If not called or called with `null`, the default values of the ticks will be used.'
```
