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
- `XyChartScalesService` holds the x and y scales of an XY chart. In a map chart,
  `MapChartScalesService` holds the attribute data scale and config in the same way.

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

The set of properties that a user specifies are referred to throughout the library as `options`.
These are a subset of properties in the config, are defined as TS interfaces. Configs or other
sub-config objects, such as data dimensions, for which a user can specify `options` should
`implement` the `options` type. These properties should be `readonly` on the class.

For a config that is input to a Data Marks component, the user will provide, minimally, an array of
data, and then a set of specifications for each data dimension of the visualization, each of which
will include a `valueAccessor` function and properties that are specific to the functionality of
that dimension. The `valueAccessor` is called on items in the `data` array to extract the value
relevant for that dimension.

The library provides default values to be used in the case that the user does not specify a property
value whenever possible.

Currently, there is no default value for `QuantitativeDimension.valueAccessor` and
`DateDimension.valueAccessor`. If a user does not provide values for those properties, an error will
be thrown in the console.

The ordinal dimension of `Bars`, `GroupedBars` and `StackedBars` has no default `valueAccessor`
either, and the builder throws an error if a user does not provide one.

### Configuration classes - architecture perspective

For each

A `config` for a Data Marks component (type `VicDataMarksConfig`), with the various data dimension
configs it includes, handles all of the parsing and manipulation of the user's data to create values
and methods needed for creating a chart. This parsing and setting of properties occurs on class
construction. The Data Marks _components_ should never have to manipulate the user's provided data
to get the information it needs to draw its marks.

All `VicDataMarksConfig` classes have a method `initPropertiesFromData`, that should be called as
the last action in the class's constructor. This method should call all methods needed to unpack the
user supplied data and properties to make the properties required for the component to draw its
marks.

Typically, this includes passing the data array down to data dimensions so that properties on those
classes can be set from the data. Each class of type `VicDataDimension` has a method,
`setPropertiesFromData`, which takes the user input data array, extracts dimension-specific values
using its `valueAccessor` to a `values` property, and then sets properties specific to that
dimension that will be used to draw marks, such as a domain, a range, a scale, and so forth.

Any functionality that requires values from multiple dimensions -- for example, setting the
`valueIndices` used to draw marks, should be located on the `config`. Likewise, data dimensions
should never handle functionality related to a particular DataMarks component/that is a property of
the DataMarks chart in its totality. For example, although the `barKey` function on the Bars
`config` only requires ordinal values, this should exist on the Bars `config` since it is only
needed by the `Bars` component, and dimensions are intended to be used across a variety of Data
Marks components. (If multiple Data Marks components needed that functionality, then we would likely
move it to the ordinal dimension class.)

### Configuration of bars: spec and resolved config

`Bars`, `GroupedBars` and `StackedBars` do not use the config classes described above. Their config
is a plain, readonly object that is made in one step when the user calls `getConfig()`, and that is
never changed afterwards. It has two parts:

1. The _spec_ holds what the user asked for: the data, the value accessors, any domains, and the
   options for labels, backgrounds and fills, with default values filled in. It is the type
   `BarsSpec`, and is available on the config as `config.spec`.
2. The _resolved_ properties hold everything that is derived from the spec and its data, such as
   `config.ordinal.domain`, `config.valueIndices` and `config.hasNegativeValues`.

We keep the two parts separate so that a reader can always tell whether a value came from the user
or was computed by the library. For example, `config.spec.ordinal.domain` is the domain that the
user set, or `undefined`, while `config.ordinal.domain` is the domain that the chart uses.

The builder makes the spec, and then passes it to a function that returns the config:
`resolveSimpleBars`, `resolveGroupedBars` or `resolveStackedBars`. These functions call one resolve
function for each data dimension (`resolveOrdinalChartPosition`, `resolveNumberChartPosition` and
`resolveOrdinalVisualValue`), and then derive the properties that require values from multiple
dimensions. Resolve functions should never change their arguments, and should return every property
at once, so that no property depends on the order in which methods are called.

The three kinds of bars differ only in how bars that share an ordinal value are arranged.
`config.layout` describes that arrangement, and its `kind` is `'simple'`, `'grouped'` or
`'stacked'`. Code that needs a property of one layout, such as the `series` of a stacked layout,
should check `kind` first.

Anything that depends on the size of the chart cannot be part of the config. Each resolved position
dimension has a `scaleForRange` method, which the component calls with the chart's current range,
and the component computes `bandSlots`, the size and offset of bars within a band, at the start of
each draw.

A chart should have only one primary marks component, since that component sets the chart's scales.
However, the library does not enforce this. If a chart has two, a mark can be asked to draw with
scales that the other mark set from a newer config. In this case the bars components skip the draw,
and draw once their own new config has set the scales. Note that if the two configs never agree on
their ordinal values, the bars will not be redrawn, and no error is thrown.
