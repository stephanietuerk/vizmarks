# Geographies Component

```custom-angular
main example
```

## Configuration

The `VicGeographiesConfigBuilder` allows you to create a configuration object for the
`GeographiesComponent`. It requires two generic types. The first should be the type of a single
datum in the array of attribute data that will be used to color the map. The second should be the
type of the `properties` object on the geojson features.

A map is drawn in layers. An attribute data layer colors each geography using the datum that matches
it, and a geojson properties layer is styled using only the geojson feature, which is useful for
drawing the outline of a country. A map can have one attribute data layer and any number of geojson
properties layers.

**Minimal example of creating a `GeographiesConfig`**

```ts
...
geographiesConfig: GeographiesConfig<StateIncomeDatum, MapGeometryProperties>;
data: StateIncomeDatum[];
...
this.geographiesConfig = this.geographies
  .boundary(this.basemap.us)
  .featureIndexAccessor((feature) => feature.properties.name)
  .attributeDataLayer((layer) =>
    layer
      .data(this.data)
      .geographies(this.basemap.states.features)
      .geographyIndexAccessor((d) => d.state)
      .equalValueRangesBins((bins) => bins.valueAccessor((d) => d.income).numBins(6))
  )
  .getConfig();
```

You must call `boundary` and `featureIndexAccessor` and create at least one layer, and the builder
will throw an error if any of these is missing. An attribute data layer must have `data`, a
`geographyIndexAccessor` and exactly one bins method. You must call `valueAccessor` on that bins
method, as well as `breakValues` if it is `customBreaksBins`.

### Missing data

A geography is drawn in the `nullColor` of the bins method when its value is `null` or `undefined`,
or when no datum matches it. The default `nullColor` is `whitesmoke`. A missing category is not one
of the map's categories, so it does not appear in the legend and does not use a color from the
`range`.

When no datum matches a geography, the library calls two of the functions that you provided with
`undefined` in place of a datum. It calls `shouldApply` from `customFills` when it draws the
geography, and it calls `formatFunction` when a user hovers over or clicks on the geography. If any
of your geographies might have no datum, these functions should allow for that. The name of the
geography in the tooltip data is what `featureIndexAccessor` returns, so it is there with or without
a datum.
