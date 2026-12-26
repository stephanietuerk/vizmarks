# Interaction

## Overview

A chart can respond to a user's pointer, for example by showing a tooltip for a bar that the user
points at, or by fading the other bars.

The library listens for pointer events on the chart, works out which mark the pointer is on, and
stores the answer as state in the chart. A _mark_ is what represents one datum, such as one bar or
one dot. A mark is _hovered_ while the pointer is on it, and it can also be _pinned_, typically by a
click, so that it stays singled out when the pointer moves away. The _active_ mark is the pinned
mark if there is one, and otherwise the hovered mark. The chart holds each of these as a
[mark record](/viz/content/interaction#the-mark-record), which is an object that describes the mark.

A mark can [become active](/viz/content/interaction#how-a-mark-becomes-active) because a user hovers
over it, because a user pins it, or because your own code pins it. You can then
[use the active mark](/viz/content/interaction#what-you-can-do-with-the-active-mark) to show a
tooltip, restyle the marks, draw additional svg elements, or update another part of your
application. Marks can also respond to
[state outside of the chart](/viz/content/interaction#changing-the-marks-from-state-outside-the-chart),
which does not make any mark active.

The library does this work without any configuration. However, if you do not use the hovered or
pinned mark in one of these ways, nothing happens when a user hovers over the chart.

## The mark record

A mark record describes one mark: the datum that it represents, the values of that datum, and where
in the chart the mark is. When a bar is hovered, for example, you receive the record of that bar. A
mark record has the same properties for every primary marks component:

- `datum`: the object from your data array that the mark represents
- `index`: the index of `datum` in that array
- `values`: the value of each of the component's dimensions, as the dimension's `valueAccessor`
  returned it
- `formatted`: the same dimensions as strings, formatted with the `formatSpecifier` or
  `formatFunction` of each dimension. A missing value is an empty string unless your
  `formatFunction` returns something else.
- `color`: the color of the mark
- `anchor`: the point, as `x` and `y`, that a tooltip is attached to
- `bounds`: the rectangle that the mark is drawn in, as `x`, `y`, `width` and `height`
- `element`: the svg element of the mark, or `null` if it has none of its own
- `group`: the records of every mark at the same position as this one, including this one
- `config`: the configuration object of the component that draws the mark

Positions are in the units of the chart's `<svg>`, so they can be used directly as attributes of
other svg elements in the chart.

The keys of `values` and `formatted` are the names of the component's dimensions:

- Bars, grouped bars and stacked bars: `x`, `y` and `color`
- Dots: `x`, `y`, `fill` and `radius`
- Lines and stacked areas: `x`, `y` and `color`
- Geographies: `geography` and `attribute`

What counts as one mark depends on the component. For bars, dots and geographies, it is one shape. A
line or an area represents many datums, so its marks are smaller: a mark of a line is the point on
the line for one datum, and a mark of a stacked area is the slice of an area at the `x` value of one
datum.

What `group` contains also depends on the component. For lines and stacked areas, it holds the
record of every category at the same `x` value. For bars, it holds the record of every bar at the
same ordinal value, such as all of the segments in a stack. For dots and geographies, it holds only
the record itself. Each record in a `group` is complete, so you can use its `anchor` or its
`element` as you would for the hovered mark.

Note that a geography may have no matching row in your data. In that case its `datum` is `undefined`
and its `index` is negative.

The record of a geography also has a `feature`, which is the geojson feature that the geography is
drawn from. It is there whether or not the geography has a row in your data, so you can use it to
show the properties of a feature that has no data, such as `geography.feature.properties.name`.

## How a mark becomes active

A chart has at most one active mark, even if it has more than one primary marks component.

### Hovering

A user hovers over a mark by moving the pointer onto it. It is then the active mark, unless another
mark is pinned, until the pointer moves to another mark or leaves the marks.

Lines are the only marks for which the pointer does not need to be on an element. Instead, the
hovered mark is the closest point that is within the `pointerDetectionRadius` of the pointer, which
is 80px by default.

### Pinning

The tooltip of a hovered mark closes when the pointer leaves the mark. Pinning keeps the mark
active, so its tooltip stays open and a user can move the pointer into it, for example to select its
text or click a link. The [actions](/viz/content/interaction#changing-the-marks-with-actions) of the
marks remain applied as well, and any
[additional svg elements](/viz/content/interaction#drawing-additional-svg-elements) remain drawn.

To let users pin a mark by clicking it, call `pinOnClick(true)` on the builder of the mark's
[tooltip configuration](/viz/content/interaction#configuring-the-tooltip).

```ts
tooltipOptions = inject(VicHtmlTooltipConfigBuilder).pinOnClick(true).getConfig();
```

While a mark is pinned, it is the active mark wherever the pointer moves. A user unpins it with the
Escape key or a click on the tooltip's backdrop. If the tooltip has
[no backdrop](/viz/content/interaction#hasBackdrop), a click on another mark pins that mark instead.

A chart has at most one pinned mark. It stays pinned when the chart is drawn again, as long as the
data contains the same object at the same index. Otherwise it is unpinned.

### Pinning from your own code

You can also make a mark active in response to something outside of the chart, such as a click on a
row of a table. Pinning is the only way to do this, because the hovered mark always follows the
pointer.

To pin a mark, you need two objects from the chart: the primary marks component, whose
`markRecordFor` method returns the record of the mark for an index in your data, and the chart's
`ChartInteractionService`, which has the methods `pin` and `unpin`. Each chart provides its own
instance of the service, so you cannot inject it in the component whose template contains the chart.
Instead, query for the chart component and read the service from it.

_Example_

```ts
import { Component, viewChild } from '@angular/core';
import { BarsComponent, ChartInteractionService, XyChartComponent } from 'vizmarks';
...
interactionService = viewChild.required(XyChartComponent, { read: ChartInteractionService });
bars = viewChild.required<BarsComponent<MetroUnemploymentDatum, string>>(BarsComponent);

pinBar(index: number): void {
  const bar = this.bars().markRecordFor(index);
  if (bar) {
    this.interactionService().pin(bar);
  }
}

unpinBar(): void {
  this.interactionService().unpin();
}
```

```angular-html
@for (row of data; track $index) {
  <button type="button" (click)="pinBar($index)">{{ row.division }}</button>
}
<button type="button" (click)="unpinBar()">Clear</button>
<vic-xy-chart [config]="chartConfig">
  <ng-container svg-elements>
    <svg:g vic-primary-marks-bars [config]="barsConfig" />
  </ng-container>
  <ng-template [vicHtmlTooltip]="barsConfig" let-bar>
    <p>{{ bar.formatted.x }}</p>
  </ng-template>
</vic-xy-chart>
```

For a map, query for `MapChartComponent` instead. `markRecordFor` returns `null` if the datum has no
mark, or if the marks have not been drawn yet. A component or directive that is inside of the chart
can inject `ChartInteractionService` directly.

A mark that your code pins behaves like one that a user pins with a click: its tooltip is shown,
`actions` are applied, and `pinnedMarkChange` emits. It stays pinned until your code calls `unpin`,
or until the marks are drawn from data that does not contain the same object at the same index. If
its tooltip has `pinOnClick(true)`, a user can also unpin it, as described above.

You can also pin a record that you read from the `hoveredMark` signal of the service, or another
record in the `group` of a mark record. Get the record when you pin it, instead of storing it: `pin`
ignores a record that does not describe a mark currently drawn in the chart, and logs a warning in
development mode. This happens if the marks have been drawn from a new configuration since the
record was made, or if the record belongs to another chart.

## What you can do with the active mark

Tooltips, actions and additional svg elements follow the active mark, whether it is hovered or
pinned. If your application should treat the two differently, you can also use the hovered mark and
the pinned mark separately.

### Showing a tooltip

To show a tooltip, add an `<ng-template>` with the `vicHtmlTooltip` directive between the tags of
the chart component, and give it the same configuration object that you give to the marks. The
configuration is how the tooltip knows which marks it belongs to, so a chart with two primary marks
components can have a different tooltip for each.

**Required imports from vizmarks**

```ts
import { VicHtmlTooltipModule } from 'vizmarks';
...
@Component({
  ...
  imports: [
    VicHtmlTooltipModule
    ...
  ],
})
```

**Minimal example of a tooltip**

```angular-html
<vic-xy-chart [config]="chartConfig">
  <ng-container svg-elements>
    <svg:g vic-primary-marks-bars [config]="barsConfig" />
  </ng-container>
  <ng-template [vicHtmlTooltip]="barsConfig" let-bar>
    <p>{{ bar.formatted.y }}</p>
    <p>{{ bar.formatted.x }}</p>
  </ng-template>
</vic-xy-chart>
```

The variable that `let-` declares, here `bar`, is the mark record. Its type is found from the type
of the configuration, so `bar.datum` has the type of your own datum.

Because lines and stacked areas provide a `group`, a tooltip for them can list every category at the
hovered `x` value.

_Example_

```angular-html
<ng-template [vicHtmlTooltip]="linesConfig" let-point>
  <p>{{ point.formatted.x }}</p>
  @for (item of point.group; track item.index) {
    <p [style.color]="item.color"> {{ item.formatted.color }}: {{ item.formatted.y }} </p>
  }
</ng-template>
```

The library positions the tooltip but does not style its content. The panel that contains the
content has the class `vic-html-tooltip-overlay`. It is outside of your component in the DOM, so
styles that target the panel must be global.

#### Configuring the tooltip

By default, a tooltip is centered above the anchor of the mark, is as large as its content, and
closes when the pointer leaves the mark. The `VicHtmlTooltipConfigBuilder` creates a configuration
that changes this, including whether a click [pins the mark](/viz/content/interaction#pinning).

A user can also close the tooltip of a hovered mark with the Escape key. The tooltip then stays
hidden until the pointer moves to another mark, or leaves the mark and returns. The mark is hovered
all the while, so actions and outputs are not affected.

**Minimal example of creating a tooltip configuration**

```ts
import { VicHtmlTooltipConfigBuilder } from 'vizmarks';
...
@Component({
  ...
  providers: [VicHtmlTooltipConfigBuilder],
})
...
tooltipOptions = inject(VicHtmlTooltipConfigBuilder)
  .anchor('pointer')
  .getConfig();
```

Pass the configuration to the template with the `vicHtmlTooltipOptions` input.

```angular-html
<ng-template [vicHtmlTooltip]="barsConfig" [vicHtmlTooltipOptions]="tooltipOptions" let-bar>
  ...
</ng-template>
```

There are no required methods. The following methods are optional.

```builder-method
name: anchor
description: Determines what the tooltip is attached to.
params:
  - name: anchor
    type: "'mark' | 'pointer' | ((markRecord: TMarkRecord) => ChartPoint)"
    description:
      - "`mark` attaches the tooltip to the `anchor` of the mark record, for example, the center of a bar. `pointer` makes the tooltip follow the pointer."
      - 'A function is called with the mark record, and returns the point to attach the tooltip to. The point is in the units of the `<svg>` of the chart, as the `anchor` of the mark record is.'
      - 'If not called, the default value is `mark`.'
```

```builder-method
name: hasBackdrop
description: Determines whether a tooltip that is pinned by a click has a backdrop, which covers the page and closes the tooltip when it is clicked.
params:
  - name: hasBackdrop
    type: 'boolean'
    description:
      - '`true` to create a backdrop, `false` to leave the rest of the page interactive while the tooltip is pinned.'
      - 'If not called, the default value is `true`. A tooltip that is not pinned never has a backdrop.'
```

```builder-method
name: offset
description: Determines how far the tooltip is moved from its anchor, in px.
params:
  - name: offset
    type: '{ x?: number; y?: number } | null'
    description:
      - '`x` moves the tooltip to the right and `y` moves it up. Use `null` to unset the offset.'
      - 'If `y` is not provided, the default value is 2, or 0 if `position` is called.'
```

```builder-method
name: panelClass
description: Determines the CSS classes that are added to the panel that contains the tooltip.
params:
  - name: panelClass
    type: 'string | string[] | null'
    description:
      - 'One or more class names, or `null` to unset them.'
      - 'The panel always has the class `vic-html-tooltip-overlay`.'
```

```builder-method
name: pinOnClick
description: Determines whether a click on a mark pins it, which keeps its tooltip open.
params:
  - name: pinOnClick
    type: 'boolean'
    description:
      - '`true` to pin a mark when it is clicked, `false` to ignore clicks.'
      - 'If not called, the default value is `false`. See [Pinning](/viz/content/interaction#pinning) for what a pinned mark does.'
```

```builder-method
name: position
description: Determines where the tooltip is placed in relation to its anchor.
params:
  - name: position
    type: 'TooltipPosition | null'
    description:
      - 'A position created with `TooltipPositionBuilder`, or `null` to use the default placements. The tooltip is placed there even if it does not fit in the window.'
      - 'If not called, the tooltip is centered above its anchor if it fits in the window, and otherwise is above and to one side of it.'
```

```builder-method
name: size
description: Specifies the size of the tooltip.
params:
  - name: size
    type: '((size: HtmlTooltipSizeBuilder) => void) | null'
    description:
      - 'A function that sets any of `width`, `height`, `minWidth`, `minHeight`, `maxWidth` and `maxHeight`, or `null` to unset the size.'
      - 'If not called, the size is determined by the content of the tooltip.'
```

#### Attaching the tooltip to another point

Provide a function to `anchor` when the tooltip should be somewhere other than at the mark or the
pointer. The following configuration keeps the tooltip at the top of the chart, above the hovered
`x` value.

_Example_

```ts
margin = { top: 8, right: 12, bottom: 36, left: 64 };

tooltipOptions = inject(VicHtmlTooltipConfigBuilder)
  // example: the area that the marks are drawn in starts below the top margin
  .anchor(({ anchor }) => ({ x: anchor.x, y: this.margin.top }))
  .getConfig();
```

If the function reads the `datum` or the `values` of the mark record, provide the type of the record
to the builder, so that TypeScript knows what they contain.

```ts
tooltipOptions = inject(VicHtmlTooltipConfigBuilder<BarRecord<MetroUnemploymentDatum, string>>)
  // example: the right end of a bar, or its left end if the division has no unemployment rate
  .anchor(({ bounds, values }) => ({
    x: values.x === null ? bounds.x : bounds.x + bounds.width,
    y: bounds.y,
  }))
  .getConfig();
```

#### Configuring the tooltip for each mark

`vicHtmlTooltipOptions` also accepts a function, which the library will call with the record of the
active mark and with its state, either `'hovered'` or `'pinned'`. Use a function when the
configuration depends on the mark. If the function returns `null`, no tooltip is shown.

_Example_

```ts
private tooltip = inject(VicHtmlTooltipConfigBuilder);

tooltipOptions = (bar: BarRecord<MetroUnemploymentDatum, string>) =>
  // example: shows no tooltip for a division that has no unemployment rate
  bar.values.x === null ? null : this.tooltip.getConfig();
```

Declare the function as a property of your component, as in this example, rather than as a method,
so that `this` refers to the component when the library calls it.

### Changing the marks with actions

To restyle the marks while one of them is active, for example by fading the others, use an _action_.
An action is a class that changes how the marks look, and undoes the change afterwards. Provide
actions to a primary marks component as an array in its `actions` input.

The library includes the following actions:

- `BarsShowLabels`: shows the label of the bar. Use it with labels that are created but not
  displayed, by calling `display(false)` on the labels builder. It has no effect on stacked bars.
- `DotsDefaultStyles`: makes all other dots light gray and draws the dot on top of them
- `LinesDefaultLinesStyles`: makes all other lines light gray and draws the line of the point on top
  of them
- `LinesDefaultMarkersStyles`: shows only the marker of the point, and enlarges it
- `LinesDefaultStyles`: applies both of the styles for lines

_Example_

```ts
actions = [new LinesDefaultStyles<MetroUnemploymentDatum>()];
```

```angular-html
<svg:g vic-primary-marks-lines [config]="linesConfig" [actions]="actions" />
```

Create the array once, as a property of your component. If you use a getter that creates it instead,
the library will remove and apply the actions again each time that it receives a new array.

#### Creating a custom action

To create your own action, implement the `MarkAction` interface, which has two methods. The library
calls `apply` with the mark record and the primary marks component when a mark becomes active, and
calls `remove` when that ends.

The following action fades every bar except the active one.

```ts
import { select } from 'd3';
import { BarsComponent, BarRecord, MarkAction } from 'vizmarks';

type Bar = BarRecord<MetroUnemploymentDatum, string>;
type Bars = BarsComponent<MetroUnemploymentDatum, string>;

export class FadeOtherBars implements MarkAction<Bar, Bars> {
  apply(bar: Bar, bars: Bars): void {
    this.selectBars(bars).style('opacity', function () {
      return this === bar.element ? null : 0.4;
    });
  }

  remove(bars: Bars): void {
    this.selectBars(bars).style('opacity', null);
  }

  private selectBars(bars: Bars) {
    return select(bars.elRef.nativeElement).selectAll<SVGRectElement, unknown>(
      `.${bars.class.bar}`
    );
  }
}
```

Provide it in the same way as the actions that the library includes.

```ts
actions = [new FadeOtherBars()];
```

When the pointer moves from one bar to another, the library calls `remove` and then `apply`. It does
the same when the marks are drawn again while one of them is active, so `apply` can always assume
that the marks have their original styles. For this reason, `remove` must undo everything that
`apply` does.

We recommend that actions set styles (`style`) and not attributes (`attr`), for two reasons. First,
the library sets the attributes of the marks when it draws them, and may be animating them when your
action is applied. Second, setting a style to `null` is enough to undo it.

Note that not every component provides `elRef`, which this action uses to select the bars. It is
available on bars, grouped bars, stacked bars and geographies. For lines, dots and stacked areas,
use the D3 selections `lineGroups`, `dotGroups` and `areas` instead.

If an action should do something different for a pinned mark, `apply` receives the state, either
`'hovered'` or `'pinned'`, as its third argument.

### Drawing additional svg elements

A tooltip is an HTML element on top of the page. To draw an svg element inside the chart, such as a
vertical line at the `x` value of a mark, use the `vicActiveMark` directive on an `<ng-template>`
among the chart's svg elements. The template is shown for the active mark, so while a mark is
pinned, it stays at that mark wherever the pointer moves.

The directive is not part of a module, so you will need to import `ActiveMarkTemplateDirective` from
`vizmarks` in your component.

```angular-html
<ng-container svg-elements>
  <svg:g vic-primary-marks-stacked-area [config]="stackedAreaConfig" />
  <ng-template [vicActiveMark]="stackedAreaConfig" let-area>
    <svg:line
      class="mark-line"
      [attr.x1]="area.bounds.x"
      [attr.x2]="area.bounds.x"
      [attr.y1]="area.bounds.y"
      [attr.y2]="area.bounds.y + area.bounds.height"
    />
  </ng-template>
</ng-container>
```

Svg elements are painted in the order in which they appear in the template, so place the
`<ng-template>` after the marks that it should cover.

Elements that you draw this way should have the style `pointer-events: none`. Without it, the
pointer will be on the new element instead of the marks, and the element will flicker.

```css
.mark-line {
  stroke: black;
  pointer-events: none;
}
```

### Using the mark record in your component

To use the hovered or pinned mark elsewhere in your application, for example to show its values next
to the chart, listen to the outputs of the primary marks component:

- `hoveredMarkChange` emits the mark record when a mark is hovered, and `null` when no mark is
- `pinnedMarkChange` emits the mark record when a mark is pinned, and `null` when it is unpinned

_Example_

```ts
hoveredBar = signal<BarRecord<MetroUnemploymentDatum, string> | null>(null);
```

```angular-html
<vic-xy-chart [config]="chartConfig">
  <ng-container svg-elements>
    <svg:g
      vic-primary-marks-bars
      [config]="barsConfig"
      (hoveredMarkChange)="hoveredBar.set($event)"
    />
  </ng-container>
</vic-xy-chart>
<p>{{ hoveredBar()?.datum?.division ?? 'Hover over a bar' }}</p>
```

An output emits again for the same mark if the marks are drawn while it is hovered or pinned,
because its position may have changed.

Alternately, a component or directive that is inside of the chart can inject
`ChartInteractionService`. The service has the signals `hoveredMark`, `pinnedMark` and `activeMark`.
Each holds a mark record or `null`, and the mark can belong to any primary marks component in the
chart. A component that contains the chart can read the same signals if it queries for the service,
as in [Pinning from your own code](/viz/content/interaction#pinning-from-your-own-code).

## Changing the marks from state outside the chart

You may want the marks to respond to something elsewhere in your application, such as a legend entry
that a user hovers over. For this, primary marks components have an `external` input, which accepts
a value of any type, and an `externalActions` input, which accepts an array of classes that say what
the value does. The value does not make any mark active, so it does not show a tooltip or apply
`actions`, and it has an effect whether or not a mark is active.

These classes implement the `ExternalAction` interface. It is similar to
[`MarkAction`](/viz/content/interaction#creating-a-custom-action), but `apply` receives the value in
place of a mark record.

_Example_

```ts
import { ExternalAction, LinesComponent } from 'vizmarks';

type Lines = LinesComponent<MetroUnemploymentDatum>;

export class HighlightDivision implements ExternalAction<string, Lines> {
  apply(division: string, lines: Lines): void {
    lines.lineGroups
      .filter(([category]) => category !== division)
      .selectAll('path')
      .style('stroke', '#ddd');
  }

  remove(lines: Lines): void {
    lines.lineGroups.selectAll('path').style('stroke', null);
  }
}
```

In your component, keep the value in a signal and set it from the elements outside of the chart.

```ts
hoveredDivision = signal<string | null>(null);
externalActions = [new HighlightDivision()];
```

```angular-html
@for (division of divisions; track division) {
  <p (mouseenter)="hoveredDivision.set(division)" (mouseleave)="hoveredDivision.set(null)">
    {{ division }}
  </p>
}
<vic-xy-chart [config]="chartConfig">
  <ng-container svg-elements>
    <svg:g
      vic-primary-marks-lines
      [config]="linesConfig"
      [external]="hoveredDivision()"
      [externalActions]="externalActions"
    />
  </ng-container>
</vic-xy-chart>
```

External actions are applied while `external` has a value, and removed when it is `null` or
`undefined`. Note that an empty string, `0` and `false` are values.

A component can have both `actions` and `externalActions`. External actions are applied first, so
where both set the same style of the same element, the action for the active mark is the one that is
visible. When the active mark or the value of `external` changes, the library removes both and
applies them again in the same order, so an action and an external action can set the same styles
without undoing each other.

## Replacing the pointer listener

A chart listens for `pointermove`, `pointerleave` and `click` events on its `<svg>`. If you need it
to respond to other events, or to respond to these differently, you can provide your own listener.

A listener is a class that implements `ChartPointerListener`. Its `listen` method receives the
chart's `<svg>` and a receiver, and must return a function that stops listening. The receiver has
three methods to call: `pointerMoved`, `pointerLeft` and `clicked`.

The following listener waits until the pointer has rested for 100 milliseconds before it reports a
position, so that a tooltip does not open while the pointer is passing over the chart.

```ts
import { Injectable } from '@angular/core';
import { pointer } from 'd3';
import { ChartPointerListener, ChartPointerReceiver } from 'vizmarks';

@Injectable()
export class RestingPointerListener implements ChartPointerListener {
  listen(svg: SVGSVGElement, receiver: ChartPointerReceiver): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const onMove = (event: PointerEvent) => {
      const [x, y] = pointer(event, svg);
      const target = event.target as Element;
      clearTimeout(timer);
      timer = setTimeout(() => receiver.pointerMoved({ x, y }, target), 100);
    };
    const onLeave = () => {
      clearTimeout(timer);
      receiver.pointerLeft();
    };
    const onClick = (event: MouseEvent) => {
      const [x, y] = pointer(event, svg);
      receiver.clicked({ x, y }, event.target as Element);
    };

    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerleave', onLeave);
    svg.addEventListener('click', onClick);

    return () => {
      clearTimeout(timer);
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerleave', onLeave);
      svg.removeEventListener('click', onClick);
    };
  }
}
```

The points that you pass to the receiver must be in the units of the `<svg>`, which is what D3's
`pointer` function returns. The second argument is the element that the pointer is on. All marks
except lines use it to find the mark.

Provide the listener with the `VIC_CHART_POINTER_LISTENER` token in the component that contains the
chart, or in a component or application configuration above it. One listener may then serve several
charts, so any state that belongs to a chart, such as `timer` in this example, should be kept inside
of `listen`.

```ts
import { VIC_CHART_POINTER_LISTENER } from 'vizmarks';
...
@Component({
  ...
  providers: [
    { provide: VIC_CHART_POINTER_LISTENER, useClass: RestingPointerListener },
  ],
})
```
