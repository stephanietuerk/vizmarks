import { select } from 'd3';
import {
  GeographiesComponent,
  GeographiesInteraction,
  InteractionAction,
} from 'vizmarks';
import { MapGeometryProperties } from 'apps/demo-app/src/app/core/services/basemap';

/** Fades the fill of every geography except the one that is hovered or pinned. */
export class FadeOtherGeographies<Datum> implements InteractionAction<
  GeographiesInteraction<Datum, MapGeometryProperties>,
  GeographiesComponent<Datum, MapGeometryProperties>
> {
  apply(
    geography: GeographiesInteraction<Datum, MapGeometryProperties>,
    geographies: GeographiesComponent<Datum, MapGeometryProperties>
  ): void {
    this.selectPaths(geographies).style('fill-opacity', function () {
      return this === geography.element ? null : 0.4;
    });
  }

  remove(
    geographies: GeographiesComponent<Datum, MapGeometryProperties>
  ): void {
    this.selectPaths(geographies).style('fill-opacity', null);
  }

  private selectPaths(
    geographies: GeographiesComponent<Datum, MapGeometryProperties>
  ) {
    return select<SVGGElement, unknown>(
      geographies.elRef.nativeElement
    ).selectAll<SVGPathElement, unknown>(`.${geographies.class.feature}`);
  }
}
