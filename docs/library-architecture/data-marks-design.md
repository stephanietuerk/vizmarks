# DataMarks

## Classes

**DataMarks**

The DataMarks class is a minimal type signature that should be extended by every component that will
furnish data and draw shapes based on that data.

#### Required properties

- layout: ChartLayoutService;
- chartScales: XyChartScalesService | MapChartScalesService;
- config: VicDataMarksConfig;
- ranges: Ranges;

#### Required methods

- setPropertiesFromConfig: () => void;
- setPropertiesFromRanges: (useTransition: boolean) => void;
- setValueArrays: () => void;
- drawMarks: () => void;

**VicDataMarksConfig**

#### Required properties

- data: Datum[]
  - an array of type Datum (TS generic) type that contains values to visualize
  - type Datum will be provided by user in specifying the config file for the DataMarks component

#### Required properties - with default values

- mixBlendMode: string
  - default value: 'normal'
  - defines how overlapping elements are blended

## Token

**DATA_MARKS**

The DATA_MARKS token is used as a type specifier and for Angular's dependency injection.

## Expected patterns of use

The below diagram (requires a Mermaid renderer) illustrates how a DataMarks component works together
with a scaled Chart component to create an expandable system with shared scales that will update DOM
elements when data/te config updates as well as when the chart is resized by the user/browser.

In the diagram, the top olive box represents the component initialization phase. The dark teal box
represents the update and draw from a config/data change cycle, and the green box (lowest)
represents the update and draw from a chart size change cycle.

Shared state lives in two services that each chart component provides, so each chart has its own
instances. Components projected into a chart inject these services, not the chart component:

- `ChartLayoutService` holds the ranges, margin, configured width and height, transition duration,
  and the chart's SVG element.
- `XyChartScalesService` holds the x and y scales of an XY chart and the `kind` of each. In a map
  chart, `MapChartScalesService` holds the attribute data scale and config in the same way.

Both services expose their state as signals, and there are two ways to consume it.

A component whose rendering depends only on the current state reads the signal in its template.

A component that draws with D3 has to respond to each update separately, because consecutive updates
can call for different kinds of draw. These components extend a marks base class, which subscribes
to `ranges$` and `scales$` (or `attributeProperties$`). Those observables emit synchronously, once
per update. When a chart's size and its data change together, the marks receive two updates in one
change detection pass. In an XY chart, the first draws immediately at the new size, and the second
transitions to the new data. An effect on the signal would run once, with the final scales only, and
the transition would be lost. (Marks in a map chart also draw twice, but both draws use the chart's
transition duration.)

Additional components akin to the AxisComponent in the chart can be added ad nauseum, and make use
of the updated scales that emit from the scales service, but that are set from the
DataMarksComponent.

```mermaid
sequenceDiagram
    participant DataMarksComponent
    participant ChartLayoutService
    participant ChartScalesService
    participant AxisComponent
    rect rgb(50, 50, 0)
    Note over DataMarksComponent: Subscribe to scales<br/>Subscribe to ranges
    Note over AxisComponent: Subscribe to scales
    ChartLayoutService->>DataMarksComponent: Emit ranges
    end
    rect rgb(0, 50, 50)
    Note over DataMarksComponent: Create scales from config / ranges
    DataMarksComponent->>ChartScalesService: Update scales
    ChartScalesService->>DataMarksComponent: Emit updated scales
    ChartScalesService->>AxisComponent: Emit updated scales
    Note over DataMarksComponent: Draw scaled marks
    Note over AxisComponent: Draw scaled axis
    end
    rect rgb(0, 100, 50)
    Note over ChartLayoutService: Chart gets resized
    ChartLayoutService->>DataMarksComponent: Emit ranges
    Note over DataMarksComponent: Update scales from config / ranges
    DataMarksComponent->>ChartScalesService: Update scales
    ChartScalesService->>DataMarksComponent: Emit updated scales
    ChartScalesService->>AxisComponent: Emit updated scales
    Note over DataMarksComponent: Draw scaled marks
    Note over AxisComponent: Draw scaled axis
    end
```

### Dump of text that maybe belongs in this doc

These are the only classes that we refer to as "config". If a config requires nested classes, those
classes will use different terms than config and generally should name the thing that they do.
(BarLabels, QuantitativeDataDimension, etc.). Classes that govern the transformation from a value to
a visual variable are referred to as `dimension`. Maps may also have classes referred to as `layer`s
that govern the association of specific geojson geometries with visual attributes and, for one
`DataLayer`, attribute data. (These layers in turn have dimension objects on them.)

The library exports a class `Vic` which a user can import into their code and use to generate the
requisite config(s). That code may look like the following:

```
Vic.barsHorizontal({
  data: filteredData,
  quantitative: Vic.dimensionQuantitative<MetroUnemploymentDatum>({
    valueAccessor: (d) => d.value,
    valueFormat: (d) => this.getQuantitativeValueFormat(d),
    domainPadding: Vic.domainPaddingPixel(),
  }),
  categorical: Vic.dimensionCategorical<MetroUnemploymentDatum, string>({
    range: ['slategray'],
  }),
  ordinal: Vic.dimensionOrdinal<MetroUnemploymentDatum, string>({
    valueAccessor: (d) => d.division,
  }),
  labels: Vic.barsLabels({
    display: true,
  }),
})
```

The set of properties that a user specifies for a Data Marks component, or for one of its data
dimensions or layers, is referred to as a `spec`. Axes, rules, tooltips and charts derive nothing
from data, so they do not have a spec. An axis config is a single readonly interface that its
builder returns as an object literal. The configs of rules, tooltips and charts are classes that
_implement_ an interface of `options`, whose properties should be `readonly` on the class.

For a config that is input to a Data Marks component, the user will provide, minimally, an array of
data, and then a set of specifications for each data dimension of the visualization, each of which
will include a `valueAccessor` function and properties that are specific to the functionality of
that dimension. The `valueAccessor` is called on items in the `data` array to extract the value
relevant for that dimension.

The library provides default values to be used in the case that the user does not specify a property
value whenever possible.

There is no default `valueAccessor` for a dimension that positions values on a chart, whether that
dimension is quantitative, date or ordinal, nor for one that maps quantitative values to a visual
property. The color of `StackedArea` has no default either, since its categories may be of any type.
In all of these cases, the builder throws an error if a user does not provide a `valueAccessor`.

### Configuration of primary marks: spec and resolved config

The config of every primary marks component — `Bars`, `GroupedBars`, `StackedBars`, `Lines`,
`StackedArea`, `Dots` and `Geographies` — handles all of the parsing of the user's data, so that the
component never has to derive values from that data in order to draw its marks. The config is a
plain, readonly object that is made in one step when the user calls `getConfig()`, and that is never
changed afterwards. It has two parts:

1. The _spec_ holds what the user asked for: the data, the value accessors, any domains, and the
   options for features such as labels, strokes and fills, with default values filled in. Its type
   is named for the mark, for example `BarsSpec` or `LinesSpec`, and it is available on the config
   as `config.spec`.
2. The _resolved_ properties hold everything that is derived from the spec and its data, such as
   `config.x.domain`, `config.valueIndices` and, for lines, `config.lines`.

We keep the two parts separate so that a reader can always tell whether a value came from the user
or was computed by the library. For example, in a `LinesConfig`, `config.spec.x.domain` is the
domain that the user set, or `undefined`, while `config.x.domain` is the domain that the chart uses.

The builder makes the spec, and then passes it to a function that returns the config, such as
`resolveLines`, `resolveDots` or `resolveStackedBars`. Specs and resolved configs should always be
interfaces and never classes. Resolve functions should never change their arguments, and should
return every property at once, so that no property depends on the order in which methods are called.

#### Data dimensions

A data dimension is split in the same way. The `_build` method of a dimension builder returns a
spec, such as a `QuantitativeChartPositionSpec`, and the resolve function of the mark calls the
matching function for each of its dimensions, such as `resolveQuantitativeChartPosition`. This
function uses the `valueAccessor` to extract one value per datum, and returns those `values` with
the `domain` and the scale that follow from them. Since values that are missing in the data are also
missing in `values`, an index into the data is always an index into `values`.

Many marks accept more than one kind of dimension in the same place. For example, the x dimension of
`Lines` can hold quantitative values or dates, and the fill of `Dots` can be categorical or
quantitative. The specs and the resolved dimensions have a property `kind`. A dimension that
positions values is `'ordinal'`, `'quantitative'` or `'date'`, and one that maps values to a visual
property is `'categorical'` or `'quantitative'`. We use two words for discrete values because a
position always puts values in a sequence, so a discrete position is ordinal, while a visual value
such as a color has no sequence, so a discrete visual value is categorical. We combine the kinds in
union types such as `ResolvedChartPosition` and `ResolvedVisualValue`. Code that needs a property of
one kind should check `kind` first, so that TypeScript can narrow the union and no cast is needed.

Any functionality that requires values from multiple dimensions, such as finding the `valueIndices`
used to draw marks, should be located in the resolve function of the mark. Likewise, data dimensions
should never handle functionality that is specific to one mark, because dimensions are intended to
be used across a variety of marks.

#### Layouts of bars

The three kinds of bars share the type `BarsConfig`, and differ only in how bars that share an
ordinal value are arranged. `config.layout` describes that arrangement, and its `kind` is
`'simple'`, `'grouped'` or `'stacked'`. Code that needs a property of one layout, such as the
`series` of a stacked layout, should check `kind` first.

#### Layers of geographies

The config of `Geographies` holds a list of resolved `layers`, in the order in which they are drawn.
The `kind` of a layer is `'attributeData'` or `'geojsonProperties'`. Every layer has its own `spec`,
an `id`, which is its position in the list, and two functions that take a geojson feature: `fill`
returns the color of the feature, and `tooltipData` returns what a tooltip can show for it. The
component and its events directive can therefore treat all layers alike.

An attribute data layer also has an `attributeDimension`, which is the resolved dimension that maps
attribute data to colors. There are five of these, one for each way of binning data, and we tell
them apart by `binType` instead of `kind`.

The `projection` is the one part of a spec that does change. The component fits it to the size of
the chart, and D3 does this by changing the projection itself.

#### Scales

Anything that depends on the size of the chart cannot be part of the config. A scale that positions
marks needs a range in pixels, and this is known only once the chart has been measured. For this
reason, a resolved position dimension has a function `scaleForRange`, which the component calls with
the chart's current range, instead of a scale.

A scale that returns a color or a radius does not depend on the size of the chart, so it is made
when the config is resolved and is available as `scale` on the dimension. This includes the
attribute data scale of a map, which the component passes to `MapChartScalesService` along with its
dimension.

In an XY chart, the component passes the `kind` of each position dimension (`'ordinal'`,
`'quantitative'` or `'date'`) to `XyChartScalesService` as `kinds`, in the same call to
`updateScales` as the scales made from those dimensions. Components that show the scales, such as
axes, read the kind there instead of inspecting the scale. Nothing else about a dimension, such as
its format, goes to the axes: an axis's format and ticks are set in its own config.

`updateScales` takes a partial update, and an update without `kinds` keeps the kinds already set.
For this reason, an update that replaces a scale with one of another kind must also set `kinds`.
Every XY primary marks component must publish `kinds` with its scales. If the scales arrive without
them, an axis does not draw, and it throws an error after the next render.

#### Reading the chart's scales

Each time that the scales update, the base class, `VicXyPrimaryMarks`, passes them to
`getMarkScales`, which every XY primary marks component must implement, and sets what it returns as
the component's `scales`. A component that has scales of its own, such as the color of lines, adds
them there. Reading `scales` before the chart has any throws an error.

#### Skipping a draw when scales do not fit

A chart should have only one primary marks component, since that component sets the chart's scales.
However, the library does not enforce this. If an XY chart has two, a mark can be asked to draw with
scales that the other mark set from a newer config.

To handle this case, every XY primary marks component must implement `scalesFitConfig`, which
returns whether the chart's scales could have been made from the component's config. The base class
calls it each time that the scales update, and skips the draw if it returns `false`. The mark then
draws once its own new config has set the scales. Note that if the two configs never agree, the mark
will not be redrawn, and no error is thrown. Note also that the check cannot tell two continuous
scales apart, so it does not make two marks in one chart a supported use.
