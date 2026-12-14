# Stacked Area Component

```custom-angular
main example
```

## Configuration

The `VicStackedAreaConfigBuilder` allows you to create a configuration object for the
`StackedAreaComponent`. It requires two generic types. The first should be the type of a single
datum in the array of data that will be passed to the component. The second should be the type of
the categories that the data are divided into, which is most commonly a `string`.

**Minimal example of creating a `StackedAreaConfig`**

```ts
...
stackedAreaConfig: StackedAreaConfig<IndustryUnemploymentDatum, string>;
data: IndustryUnemploymentDatum[];
...
this.stackedAreaConfig = this.stackedArea
  .data(this.data)
  .xDate((x) => x.valueAccessor((d) => d.date))
  .y((y) => y.valueAccessor((d) => d.value))
  .color((color) => color.valueAccessor((d) => d.industry))
  .getConfig();
```

You must call `valueAccessor` on the `x`, `y` and `color` dimensions, and the builder will throw an
error if any of them is missing. The `color` dimension requires one because its values determine
which area a datum belongs to.

A datum that has no `x` value cannot be placed in the stack, so it is left out of the chart. A datum
that has an `x` value but whose `y` value is `null` or `undefined` is drawn as 0.
