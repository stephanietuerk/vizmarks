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

Shared state lives in services that each chart component provides, so each chart has its own
instances. Components projected into a chart inject these services, not the chart component:

- `ChartLayoutService` holds the ranges, margin, configured width and height, transition duration,
  and the chart's SVG element.
- `XyChartScalesService` holds the x and y scales of an XY chart and the `kind` of each. In a map
  chart, `MapChartScalesService` holds the attribute data scale and config in the same way.
- `ChartInteractionService` holds what the pointer is on. It is described in
  [Interaction](#interaction).

The layout and scales services expose their state as signals, and there are two ways to consume it.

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
builder returns as an object literal, and so is a tooltip config. The configs of rules and charts
are classes that _implement_ an interface of `options`, whose properties should be `readonly` on the
class.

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
plain, readonly object that is made in one step when the user calls `build()`, and that is never
changed afterwards. It has two parts:

1. The _spec_ holds what the user asked for: the data, the value accessors, any domains, and the
   options for features such as labels, strokes and fills, with default values filled in. Its type
   is named for the marks, for example `BarsSpec` or `LinesSpec`, and it is available on the config
   as `config.spec`.
2. The _resolved_ properties hold everything that is derived from the spec and all of its data, such
   as `config.x.domain` and `config.color.scale`.

We keep the two parts separate so that a reader can always tell whether a value came from the user
or was computed by the library. For example, in a `LinesConfig`, `config.spec.x.domain` is the
domain that the user set, or `undefined`, while `config.x.domain` is the domain that the chart uses.

The builder makes the spec, and then passes it to a function that returns the config, such as
`resolveLines`, `resolveDots` or `resolveStackedBars`. Specs and resolved configs should always be
interfaces and never classes. Resolve functions should never change their arguments, and should
return every property at once, so that no property depends on the order in which methods are called.

#### Data dimensions

A data dimension is split in the same way. The `_build` method of a dimension builder returns a
spec, such as a `QuantitativeChartPositionSpec`, and the resolve function of the marks calls the
matching function for each of their dimensions, such as `resolveQuantitativeChartPosition`. This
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

Any functionality that requires values from multiple dimensions, such as finding the indices of the
datums that have marks, should be located in the resolve function of the marks, or, for lines and
bars, in the functions that find the datums of one chart. Likewise, data dimensions should never
handle functionality that is specific to one marks component, because dimensions are intended to be
used across a variety of marks.

#### Layouts of bars

The three kinds of bars share the type `BarsConfig`, and differ only in how bars that share an
ordinal value are arranged. `config.layout` describes that arrangement, and its `kind` is
`'simple'`, `'grouped'` or `'stacked'`. Code that needs a property of one layout, such as the
`series` of a stacked layout, should check `kind` first.

#### The datums of one chart

A config of `Lines` or `Bars` can be bound in several charts, and each chart has its own marks
component for that config. The config holds what comes from all of the data: the values of each
dimension, the color scale and the domains. What depends on which datums a chart draws is held by
the marks component instead, since the component is what exists once for each chart. A
`LinesComponent` has `valueIndices` and `lines`, and a `BarsComponent` has `valueIndices`.

A config of `Lines`, `Bars` or `GroupedBars` may have a `multiples` dimension, which the user sets
with `.multiples()` on the builder and which assigns each datum to one chart of a set. The user
binds the config in every chart of the set, and gives each chart the value whose datums it draws
with `[multiple]` on `vic-xy-chart`. The chart holds that value in its `XyChartScalesService` as the
signal `multiple`, so that every marks component in the chart reads the same value.

A component finds what it draws from its config with pure functions in the config's folder, such as
`getLinesValueIndices`, `getLines` and `getBarsValueIndices`, which are not part of the public API.
Each function takes the config and the chart's value. With a `multiples` dimension, the datums of a
chart are those whose `multiples` value equals the chart's value, compared as in an `InternSet`, so
that Dates compare by time. With no `multiples` dimension, every chart draws all of the data of its
config, whatever its value. For simple bars, the one bar for each ordinal value is the first datum
with that value among the chart's datums. Grouped bars have a bar for each of the chart's datums
whose ordinal value and category are in their domains. Indices are indices into the config's whole
data, so that `markRecordFor(index)`, keys and tooltips work in the same way in every chart.

The component keeps what it found while its config and its chart's value are the same, and draws
again when the chart's value changes. A config with a `multiples` dimension in a chart that has no
`[multiple]` draws nothing, and a chart value that is not in the `multiples` domain gives a chart
with no datums. Neither can be caught at compile time, so in development mode the first logs an
error and the second a warning.

Every chart of a set has the same domains. These come from the config, and the resolve function
finds them from the datums whose `multiples` value is in the `multiples` domain. Without a
`multiples` domain set by the user that is all of the data. A user who restricts the `multiples`
domain gets domains from the datums of the charts that exist. The resolve functions of the data
dimensions take an optional `countsForDomain`, a function of a datum's index, for this purpose. A
resolved dimension holds one value per datum in the data, and only its domain comes from fewer
datums. The color scale follows the same rule, so a category has the same color in every chart.

Grouped and stacked bars share `BarsConfig` and the bars component, so they have `valueIndices` in
the same way. The grouped bars builder extends the bars builder, and has its `multiples` method. The
stacked bars builder does not, so a stacked config has no `multiples` dimension and draws all of its
data in every chart. The `series` of a stacked layout is on the config, and is computed from all of
the data.

The configs of `Dots` and `StackedArea` hold their `valueIndices`, and these functions do not apply
to them. They have no `multiples` dimension, so they draw all of their data in every chart.

#### Layers of geographies

The config of `Geographies` holds a list of resolved `layers`, in the order in which they are drawn.
The `kind` of a layer is `'attributeData'` or `'geojsonProperties'`. Every layer has its own `spec`,
an `id`, which is its position in the list, and two functions that take a geojson feature: `fill`
returns the color of the feature, and `tooltipData` returns the values that go into its mark record.
The component can therefore treat all layers alike.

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
`getMarksScales`, which every XY primary marks component must implement, and sets what it returns as
the component's `scales`. A component that has scales of its own, such as the color of lines, adds
them there. Reading `scales` before the chart has any throws an error.

#### Skipping a draw when scales do not fit

A chart should have only one primary marks component, since that component sets the chart's scales.
However, the library does not enforce this. If an XY chart has two, one can be asked to draw with
scales that the other set from a newer config.

To handle this case, every XY primary marks component must implement `scalesFitConfig`, which
returns whether the chart's scales could have been made from the component's config. The base class
calls it each time that the scales update, and skips the draw if it returns `false`. The component
then draws once its own new config has set the scales. Note that if the two configs never agree, the
component will not draw again, and no error is thrown. Note also that the check cannot tell two
continuous scales apart, so it does not make two primary marks components in one chart a supported
use.

### Interaction

The library responds to the pointer in three steps. A listener on the chart's `<svg>` reports where
the pointer is, a service asks the marks which mark is there, and tooltips, templates, actions and
outputs read the answer from the service. The code is in `lib/interaction`, except for the tooltip,
which is in `lib/tooltips`.

We keep the listening in one place, instead of on the elements of each marks component, for two
reasons. First, a component can then answer for a position where it has no element, as lines do for
the closest point. Second, a component does not need to know what its answer is used for, so a new
consumer requires no change to the marks.

```mermaid
sequenceDiagram
    participant Listener as ChartPointerListener
    participant Service as ChartInteractionService
    participant Marks as Primary marks component
    participant Consumers as Tooltip, template, actions, outputs
    Marks->>Service: register
    Listener->>Service: pointerMoved(point, target)
    Note over Consumers: Read hoveredMark, pinnedMark or activeMark
    Service->>Marks: markRecordAt(point, target)
    Marks-->>Service: Mark record or null
    Service-->>Consumers: Mark record or null
    Note over Marks: Draws
    Marks->>Service: marksDrawn
    Note over Service: Finds hovered and pinned marks again
```

#### Mark records

A `MarkRecord` describes one mark: the datum that it represents, the values of that datum, and where
the mark is drawn. It is named for the mark and not for an _interaction_, which is an event in which
a user moves the pointer onto or off a mark, or clicks it. A marks component can provide a record of
any of its marks, whether or not a user has interacted with it. The type is the same for every marks
component, except for the type of the datum and the keys of `values` and `formatted`, which are the
names of the component's dimensions.

In lines and stacked areas, one element represents many datums, so a mark is a part of the element.
In lines it is the point on a line at one datum, and in a stacked area it is the slice of an area at
one datum. A line or an area is a series of marks.

The `group` of a record holds the records of every mark at the same position on the component's
shared dimension, including the record itself. All records of a group have the same `group` array,
so a record contains itself and cannot be converted to JSON.

Every position in it is in chart coordinates, which are the units of the chart's `<svg>`. Code that
needs a position on the screen, such as the tooltip, must convert it, because the two differ when a
chart is scaled by its `viewBox`.

Each primary marks component defines its mark record in `[mark-name]-record.ts`, for example
`BarRecord` in `bar-record.ts`. The function in that file that describes a mark takes the config and
an index, so it can be tested without drawing a chart.

A marks component can add properties of its own to its mark record. `GeographyRecord` has a
`feature`, the geojson feature that the geography is drawn from, because a geography can be drawn
without a datum, and `datum` then says nothing about it.

#### What a primary marks component must do

Every primary marks component implements `InteractiveMarks`, which has two methods:

- `markRecordAt` returns the record of the mark at a position, or `null` if there is none.
- `markRecordFor` returns the record of the mark for the index of a datum, or `null` if that datum
  has no mark. The service uses it to find a pinned mark again after a draw, and to find which
  component draws a mark that is pinned from code.

Both methods should return `null` if the marks in the DOM were not drawn from the component's
current config, since the positions would then not match what the user sees.

The component calls `connectInteractiveMarks` when it is constructed. This registers it with the
service until it is destroyed, runs its actions, and returns the sources of its `hoveredMarkChange`
and `pinnedMarkChange` outputs. The component must also call `marksDrawn` at the end of `drawMarks`.
A component draws again when its config or size changes, and this can move the mark at the pointer
or remove it.

#### ChartInteractionService

The service exposes its state as signals: `pointer`, `hoveredMark`, `pinnedMark`, and `activeMark`,
which is the pinned mark if there is one and the hovered mark otherwise. If several marks components
draw at the same position, the service uses the one that is painted on top.

The service has no policy. It does not know about tooltips or actions, and a click does not pin
anything unless a consumer calls `pin`. Marks are asked for the hovered mark only when something
reads it, so a chart that does not respond to the pointer does no work to find it.

`pin` accepts any record of a mark in the chart, including one that the service has not reported,
such as a record from `markRecordFor` or from the `group` of another record. A mark record does not
say which marks component it came from, so the service asks each registered component for its mark
at the same index, and compares the config, datum and element. If no component draws the mark, `pin`
ignores the record. It also logs a warning in development mode, because the record is either
outdated or from another chart, and otherwise nothing would tell the user why no mark was pinned.

`hoveredMark` keeps the same object while the pointer moves within one mark. A consumer that reads
it therefore runs once per mark, and not once per pointer event.

#### Actions

An `MarkAction` has two methods: `apply` changes the marks for the active mark, and `remove` undoes
this. The library decides when to call them. It applies actions again after each draw, and calls
`remove` first whenever an action has already been applied, so an action does not need to keep state
of its own.

An `ExternalAction` has the same two methods, but `apply` receives the value of the marks
component's `external` input. Both kinds run in one effect, because either can undo a style that the
other set. External actions are applied first, so that where both set the same style of an element,
`actions` decide.

Actions should set styles instead of attributes, and `remove` should set those styles to `null`. The
attributes belong to the draw, and an action that changes them has to know what the draw would have
set.

#### Templates

`ng-template[vicHtmlTooltip]` and `ng-template[vicActiveMark]` both take the config of a marks
component and show their template for the active mark, if it is one of that component's. They
compare the config by identity, so the user must pass the same object to the template and to the
marks component.

The tooltip is a CDK overlay whose origin is a point. The `anchor` of the tooltip's config decides
which point: the `anchor` of the mark record, the pointer, or what a function returns for the
record. All of these are in chart coordinates, and are converted to screen coordinates with the
matrix of the `<svg>` each time that the overlay is positioned. The tooltip is also what pins a mark
on a click, if its config has `pinOnClick`, and what unpins it when a user clicks the backdrop or
presses Escape.

Escape hides the tooltip of a mark that is hovered and not pinned. This is state of the tooltip and
not of the service, so `hoveredMark` does not change and actions continue to apply. The tooltip is
shown again when the pointer moves to another mark, or leaves the mark and returns. It listens for
Escape through the CDK, which gives a key only to the topmost overlay that listens. If the chart is
in a dialog, the first Escape therefore closes the tooltip, and the next one reaches the dialog.

#### Replacing the listener

The chart gets its listener from the `VIC_CHART_POINTER_LISTENER` token. A user can provide their
own `ChartPointerListener` above the chart, for example, to respond only when the pointer rests.
Everything after the listener stays the same, because the listener has access only to the three
methods of `ChartPointerReceiver`.
