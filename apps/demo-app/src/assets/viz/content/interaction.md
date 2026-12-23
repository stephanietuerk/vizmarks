# Interaction

## Overview

Users can respond to a pointer on a chart in several ways: show a tooltip, restyle the marks, draw
an additional svg element at the datum, or pass the datum to another part of an application.

All of these start from an _interaction_, which is an object that describes one datum that a primary
marks component has drawn: the row of your data, its values, and where in the chart it is. When the
pointer is on a bar, for example, the interaction describes that bar. We say that the datum is
_hovered_. A datum can also be _pinned_, which keeps it in place when the pointer moves away,
typically after a click.

Every primary marks component reports interactions without any configuration. If you do not use them
in one of the ways described on this page, nothing happens when a user hovers over the chart.

## What an interaction contains

An interaction has the same properties for every primary marks component:

- `datum`: the object from your data array
- `index`: the index of `datum` in that array
- `values`: the value of each of the component's dimensions, as the dimension's `valueAccessor`
  returned it
- `formatted`: the same dimensions as strings, formatted with the `formatSpecifier` or
  `formatFunction` of each dimension. A missing value is an empty string unless your
  `formatFunction` returns something else.
- `color`: the color that the datum is drawn with
- `anchor`: the point, as `x` and `y`, that a tooltip is attached to
- `bounds`: the rectangle that the datum is drawn in, as `x`, `y`, `width` and `height`
- `element`: the svg element that represents the datum, or `null` if there is none
- `group`: every datum that is drawn at the same position as this one, including this one
- `config`: the configuration object of the component that reported the interaction

Positions are in the units of the chart's `<svg>`, so they can be used directly as attributes of
other svg elements in the chart.

The keys of `values` and `formatted` are the names of the component's dimensions:

- Bars, grouped bars and stacked bars: `x`, `y` and `color`
- Dots: `x`, `y`, `fill` and `radius`
- Lines and stacked areas: `x`, `y` and `color`
- Geographies: `geography` and `attribute`

What `group` contains also depends on the component. For lines and stacked areas, it holds the datum
of every category at the same `x` value. For bars, it holds every bar at the same ordinal value,
such as all of the segments in a stack. For dots and geographies, it holds only the datum itself.

Note that a geography may have no matching row in your data. In that case its `datum` is `undefined`
and its `index` is negative.

The interaction of a geography also has a `feature`, which is the geojson feature that the geography
is drawn from. It is there whether or not the geography has a row in your data, so you can use it to
show the properties of a feature that has no data, such as `geography.feature.properties.name`.

Lines are the only marks for which the pointer does not need to be on an element. Instead, they
report the closest point that is within the `pointerDetectionRadius` of the pointer, which is 80px
by default.

## Showing a tooltip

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

The variable that `let-` declares, here `bar`, is the interaction. Its type is found from the type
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

### Configuring the tooltip

By default, a tooltip is centered above the anchor of the datum, is as large as its content, and
closes when the pointer leaves the datum. The `VicHtmlTooltipConfigBuilder` creates a configuration
that changes this.

A user can also close a tooltip with the Escape key. The tooltip then stays hidden until the pointer
moves to another datum, or leaves the datum and returns. The datum is _hovered_ all the while, so
actions and outputs are not affected.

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
    type: "'mark' | 'pointer' | ((interaction: TInteraction) => ChartPoint)"
    description:
      - "`mark` attaches the tooltip to the `anchor` of the interaction, for example, the center of a bar. `pointer` makes the tooltip follow the pointer."
      - 'A function is called with the interaction, and returns the point to attach the tooltip to. The point is in the units of the `<svg>` of the chart, as the `anchor` of the interaction is.'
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
description: Determines whether a click on a datum pins it, which keeps its tooltip open.
params:
  - name: pinOnClick
    type: 'boolean'
    description:
      - '`true` to pin a datum when it is clicked, `false` to ignore clicks.'
      - 'If not called, the default value is `false`.'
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

### Attaching the tooltip to another point

Provide a function to `anchor` when the tooltip should be somewhere other than at the datum or the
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

If the function reads the `datum` or the `values` of the interaction, provide the type of the
interaction to the builder, so that TypeScript knows what they contain.

```ts
tooltipOptions = inject(
  VicHtmlTooltipConfigBuilder<BarsInteraction<MetroUnemploymentDatum, string>>
)
  // example: the right end of a bar, or its left end if the division has no unemployment rate
  .anchor(({ bounds, values }) => ({
    x: values.x === null ? bounds.x : bounds.x + bounds.width,
    y: bounds.y,
  }))
  .getConfig();
```

### Configuring the tooltip for each datum

`vicHtmlTooltipOptions` also accepts a function, which the library will call with the interaction
and with its state, either `'hovered'` or `'pinned'`. Use a function when the configuration depends
on the datum. If the function returns `null`, no tooltip is shown.

_Example_

```ts
private tooltip = inject(VicHtmlTooltipConfigBuilder);

tooltipOptions = (bar: BarsInteraction<MetroUnemploymentDatum, string>) =>
  // example: shows no tooltip for a division that has no unemployment rate
  bar.values.x === null ? null : this.tooltip.getConfig();
```

Declare the function as a property of your component, as in this example, rather than as a method,
so that `this` refers to the component when the library calls it.

## Pinning a datum

Pinning lets a user move the pointer into a tooltip, for example to select its text or click a link.
To allow it, call `pinOnClick(true)` on the tooltip builder.

```ts
tooltipOptions = inject(VicHtmlTooltipConfigBuilder).pinOnClick(true).getConfig();
```

While a datum is pinned, its tooltip stays open and receives pointer events, and moving the pointer
over other data does not change it. A click on the backdrop or the Escape key unpins the datum. If
the tooltip has no backdrop, a click on another datum pins that one instead.

A chart has at most one pinned datum. It stays pinned when the chart is drawn again, as long as the
data still contains the same object at the same index. Otherwise it is unpinned.

## Drawing additional svg elements at a datum

A tooltip is an HTML element on top of the page. To draw an svg element inside the chart while a
datum is hovered, such as a vertical line at its `x` value, use the `vicInteraction` directive on an
`<ng-template>` among the chart's svg elements. The directive is not part of a module, so you will
need to import `InteractionTemplateDirective` from `vizmarks` in your component.

```angular-html
<ng-container svg-elements>
  <svg:g vic-primary-marks-stacked-area [config]="stackedAreaConfig" />
  <ng-template [vicInteraction]="stackedAreaConfig" let-area>
    <svg:line
      class="hover-line"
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
.hover-line {
  stroke: black;
  pointer-events: none;
}
```

Note that the template is shown for the hovered datum only, and not for a pinned one.

## Changing the marks with actions

An _action_ is a class that changes how the marks look while one of their data is hovered or pinned.
Provide actions to a primary marks component as an array in its `actions` input.

The library includes the following actions:

- `BarsShowLabels`: shows the label of the bar. Use it with labels that are created but not
  displayed, by calling `display(false)` on the labels builder. It has no effect on stacked bars.
- `DotsDefaultStyles`: makes all other dots light gray and draws the dot on top of them
- `LinesDefaultLinesStyles`: makes all other lines light gray and draws the line on top of them
- `LinesDefaultMarkersStyles`: shows only the point marker of the datum, and enlarges it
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

### Creating a custom action

To create your own action, implement the `InteractionAction` interface, which has two methods. The
library calls `apply` with the interaction and the primary marks component when a datum becomes
hovered or pinned, and calls `remove` when that ends.

The following action fades every bar except the one that is hovered or pinned.

```ts
import { select } from 'd3';
import { BarsComponent, BarsInteraction, InteractionAction } from 'vizmarks';

type Bar = BarsInteraction<MetroUnemploymentDatum, string>;
type Bars = BarsComponent<MetroUnemploymentDatum, string>;

export class FadeOtherBars implements InteractionAction<Bar, Bars> {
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
the same when the marks are drawn again while a datum is hovered, so `apply` can always assume that
the marks have their original styles. For this reason, `remove` must undo everything that `apply`
does.

We recommend that actions set styles (`style`) and not attributes (`attr`), for two reasons. First,
the library sets the attributes of the marks when it draws them, and may be animating them when your
action is applied. Second, setting a style to `null` is enough to undo it.

Note that not every component provides `elRef`, which this action uses to select the bars. It is
available on bars, grouped bars, stacked bars and geographies. For lines, dots and stacked areas,
use the D3 selections `lineGroups`, `dotGroups` and `areas` instead.

If an action should do something different for a pinned datum, `apply` receives the state, either
`'hovered'` or `'pinned'`, as its third argument.

## Changing the marks from outside the chart

Actions follow the pointer in the chart. However, you may want the marks to respond to something
elsewhere in your application, such as a legend entry that a user hovers over. For this, primary
marks components have an `external` input, which accepts a value of any type, and an
`externalActions` input, which accepts an array of classes that say what the value does.

These classes implement the `ExternalAction` interface. It is similar to `InteractionAction`, but
`apply` receives the value in place of an interaction.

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
where both set the same style of the same element, the action for the hovered or pinned datum is the
one that is visible.

## Using interactions in your component

To use an interaction in your own code, listen to the outputs of the primary marks component:

- `hoveredChange` emits the interaction when a datum is hovered, and `null` when no datum is
- `pinnedChange` emits the interaction when a datum is pinned, and `null` when it is unpinned

_Example_

```ts
hoveredBar = signal<BarsInteraction<MetroUnemploymentDatum, string> | null>(null);
```

```angular-html
<vic-xy-chart [config]="chartConfig">
  <ng-container svg-elements>
    <svg:g vic-primary-marks-bars [config]="barsConfig" (hoveredChange)="hoveredBar.set($event)" />
  </ng-container>
</vic-xy-chart>
<p>{{ hoveredBar()?.datum?.division ?? 'Hover over a bar' }}</p>
```

An output emits again for the same datum if the marks are drawn while it is hovered or pinned,
because its position may have changed.

Alternately, a component or directive that is inside of the chart can inject
`ChartInteractionService`. The service has the signals `hovered`, `pinned`, and `active`, which is
the pinned interaction if there is one and otherwise the hovered one. These signals hold the
interactions of every primary marks component in the chart. The service also has `pin` and `unpin`
methods, which you can use to pin a datum in response to something other than a click.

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
except lines use it to find the datum.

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
