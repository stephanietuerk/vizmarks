# Library Interface

## Motivations

We aim to provide users with a dependable and intuitive application programming interface.

A dependable interface is one that behaves consistently and correctly, and that has only necessary
changes from the user's perspective. An intuitive interface is one that makes as few demands on a
user's cognitive load as possible to provide the required functionality.

This is typically achieved through clear names, consistent semantics and behaviors across features,
and presenting users with a streamlined mental model of the library that does not expose unnecessary
implementation details. (Obviously what constitutes an implementation detail that a user needs to
know about is a highly context-specific question.)

In light of that, we work with the following principles:

- Making a chart with the library should be a consistent experience across the different components
  we offer.
- Our target user is most familiar with the JavaScript eco system, including D3. Things should feel
  like familiar JavaScript-y ways of doing things.
- The library should provide feedback to the user when they have incorrectly implemented something
  or failed to implement something. TypeScript is our first line of defense as it prevents incorrect
  or incomplete implementations.
- It should not be possible for users to manipulate underlying code via the exposed parts of the
  project. Use TypeScript to control setting and getting of properties as well as calling of
  methods. Mark things private or protected and/or readonly.

## API Design

We have created viz as a set of _composable_ components that a user can arrange to create data
visualizations rather than as discrete charts.

We have chosen this approach for two reasons. First we want users to be able to take advantage of
the expressiveness and variation afforded by understanding data visualizations as set of mappings of
data variables to visual variables. (This is sometimes referred to as a
[Grammar of Graphics](https://vita.had.co.nz/papers/layered-grammar) approach, after Leland
Wilkinson's 1999 book, _The Grammar of Graphics_.) Second, we wanted the experience of building the
visualizations in code to match this expressiveness and flexibility, and thus likewise favor
[composition over inheritance](https://en.wikipedia.org/wiki/Composition_over_inheritance) in our
component architecture to provide a flexible foundation upon which additional or custom features can
easily be added.

We likewise should aim to reinforce this conception of "creating a chart" with how we ask users to
undertake that work. When a user provides specifications for their chart, they should understand the
experience, fundamentally, as providing a set of instructions per data variable to be visually
displayed in the chart. We call these sets of instructions a "dimension".

### Configuration classes - architecture perspective

The library provides the user with two different types of functionality -- Angular components, and
classes that are used to create configuration objects that the user provides to the components.

All exported classes (components and configuration classes) should be prefixed with `Vic` to
indicate that they are part of the library.

The code that creates configuration objects should be in a separate directory called `config`. For a
`PrimaryMarks` component, that directory should contain four files: `[component-name]-spec.ts`,
`[component-name]-config.ts`, `resolve-[component-name].ts`, and `[component-name]-builder.ts`. For
example

```
├── lib
│   ├── my-viz
│   │   ├── config
│   │   │   ├── my-viz-builder.ts // class VicMyVizConfigBuilder
│   │   │   ├── my-viz-config.ts // interface MyVizConfig
│   │   │   ├── my-viz-spec.ts // interface MyVizSpec
│   │   │   ├── resolve-my-viz.spec.ts // tests for resolve-my-viz.ts
│   │   │   ├── resolve-my-viz.ts // function resolveMyViz
│   │   ├── my-viz.component.html // template for my-viz.component
│   │   ├── my-viz.component.scss // styles for my-viz.component
│   │   ├── my-viz.component.spec.ts // tests for my-viz.component
│   │   ├── my-viz.component.ts // @Component() class MyVizComponent
│   │   ├── my-viz.cy.ts // Cypress tests for my-viz component
│   │   ├── my-viz.module.ts // NgModule for my-viz
```

The spec (`config/my-viz-spec.ts`) represents what the user asked for. It should include only
properties that a user can provide values for, along with the few that the library sets on every
config, such as `marksClass`.

The config (`config/my-viz-config.ts`) holds the spec, and the properties that the component needs
to draw the visualization and that are derived from the user's data. The resolve function
(`config/resolve-my-viz.ts`) takes a spec and returns a config. Both the spec and the config should
always be a readonly interface and never a class. The reasons for this design are described in
[DataMarks](./data-marks-design.md).

Components that derive nothing from data have no spec and no resolve function. An axis config is a
single readonly interface that the builder returns as an object literal, and so is a tooltip config.
The configs of quantitative rules and charts are classes, which _implement_ an interface of options
(`[component-name]-options.ts`) that plays the part of the spec.

We allow the user to provide values for the spec in the builder class (`config/my-viz-builder.ts` /
`VicMyVizConfigBuilder`). Each builder class that a user interacts with should have a `getConfig`
method that returns a new config for the component that a user must call. All properties on the
builder class should be `private` or, in the case that we extend the builder class for another
component type, for example, with Bars and Stacked Bars, `protected.`

#### Sub-config configuration objects

The builder classes should also allow users to set properties on any sub-config configurations that
are necessary for the component, such as dimensions, layers, etc. The methods to set those objects
should be named to help the user understand that they cannot directly provide a value as the
method's argument, but instead should provide a callback that itself configures the properties.
Those methods should new an instance of the builder object for the sub-config configuration object.

The methods on the sub-configuration classes that return the sub-configuration object are never
called by the user, and thus are named `_build.` These `_build` methods should instead be called _by
the library_ in the top level builder's build method. _Note: ideally the `_build` methods on
sub-config builder classes would be private, but right now we don't have a good solution to that.
For the time being we prefix them with an underscore for visual distinction._

#### Setting default values and validation

In addition to facilitating user configuration, the builder class is also responsible for 1. setting
default values for properties that can have defaults, and 2. validating the user's configurations.

To set defaults, we create a `DEFAULT` object that contains the default values that is assigned to
the builder class in its constructor method.

Validation should be run immediately before the creation of the config in the `getConfig` method.
The validation method should new any sub-configs that it can in the case that a user did not
manually configure (for example, if all properties on the sub-config have default values, we should
make user configuration of that sub-config optional, and create it ourselves during validation), and
should throw errors if required properties have not been set by the user.

### Responding to the pointer

A user should not have to work with pointer events to respond to them. Instead, every primary marks
component provides a _mark record_, which describes the mark at the pointer in the same terms that
the user configured the chart in: `values` and `formatted` have one key for each dimension. Whatever
a user learns from a tooltip on bars therefore holds for one on lines or on a map.

There are four ways to use a mark record, and each one fits a different task:

- `ng-template[vicHtmlTooltip]` shows html at the mark.
- `ng-template[vicActiveMark]` draws svg elements at the mark.
- The `actions` input of the marks restyles the marks that are drawn. Its counterpart,
  `externalActions`, restyles them in response to state from outside the chart, which the user
  provides in the `external` input.
- The `hoveredMarkChange` and `pinnedMarkChange` outputs pass the mark record to the user's own
  component.

We follow three principles when we add to this part of the library.

1. The template is where the user says what is shown. A tooltip's content is a template that
   receives the mark record, so the user does not need to keep the hovered mark in their component.
   The config of a tooltip, which `VicHtmlTooltipConfigBuilder` creates, covers only what a template
   cannot express, such as size, position, the point that the tooltip is attached to, and whether a
   click pins it.
2. A tooltip or an `ng-template[vicActiveMark]` finds its marks by their config, which the user
   passes to both. The type of the template's variable follows from the type of that config, so
   TypeScript can check the user's template with no annotation.
3. Nothing happens unless the user asks for it. Marks have no hover styles by default, and a click
   does nothing unless the tooltip's config has `pinOnClick`.

How the marks and the chart work together to respond to the pointer is described in
[DataMarks](./data-marks-design.md#interaction).
