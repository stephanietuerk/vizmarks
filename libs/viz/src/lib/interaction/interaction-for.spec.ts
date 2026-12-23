import { inject } from '@angular/core';
import { Polygon } from 'geojson';
import { BarsInteraction } from '../bars/bars-interaction';
import { BarsConfig } from '../bars/config/bars-config';
import { DotsConfig } from '../dots/config/dots-config';
import { DotsInteraction } from '../dots/dots-interaction';
import { GeographiesConfig } from '../geographies/config/geographies-config';
import { GeographiesInteraction } from '../geographies/geographies-interaction';
import { GroupedBarsConfig } from '../grouped-bars/config/grouped-bars-config';
import { LinesConfig } from '../lines/config/lines-config';
import { LinesInteraction } from '../lines/lines-interaction';
import { StackedAreaConfig } from '../stacked-area/config/stacked-area-config';
import { StackedAreaInteraction } from '../stacked-area/stacked-area-interaction';
import { StackedBarsConfig } from '../stacked-bars/config/stacked-bars-config';
import {
  HtmlTooltipConfig,
  HtmlTooltipConfigFunction,
} from '../tooltips/html-tooltip/config/html-tooltip-config';
import { VicHtmlTooltipConfigBuilder } from '../tooltips/html-tooltip/config/html-tooltip-builder';
import { InteractionFor } from './interaction-for';

interface Row {
  state: string;
  value: number;
}

type IsSame<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

// Each line fails the test build if its types are not as stated.
const isTyped: [
  IsSame<InteractionFor<BarsConfig<Row, string>>, BarsInteraction<Row, string>>,
  IsSame<InteractionFor<BarsConfig<Row, Date>>, BarsInteraction<Row, Date>>,
  IsSame<
    InteractionFor<GroupedBarsConfig<Row, string>>,
    BarsInteraction<Row, string>
  >,
  IsSame<
    InteractionFor<StackedBarsConfig<Row, string>>,
    BarsInteraction<Row, string>
  >,
  IsSame<
    InteractionFor<BarsConfig<Row, string> | null | undefined>,
    BarsInteraction<Row, string>
  >,
  IsSame<InteractionFor<DotsConfig<Row>>, DotsInteraction<Row>>,
  IsSame<
    InteractionFor<DotsConfig<Row, Date, number> | null | undefined>,
    DotsInteraction<Row>
  >,
  IsSame<
    InteractionFor<LinesConfig<Row> | null | undefined>,
    LinesInteraction<Row>
  >,
  IsSame<
    InteractionFor<StackedAreaConfig<Row, string>>,
    StackedAreaInteraction<Row, string>
  >,
  IsSame<
    InteractionFor<StackedAreaConfig<Row, Date> | null | undefined>,
    StackedAreaInteraction<Row, Date>
  >,
  IsSame<
    InteractionFor<GeographiesConfig<Row, { name: string }>>,
    GeographiesInteraction<Row, { name: string }>
  >,
  IsSame<
    InteractionFor<
      GeographiesConfig<Row, { name: string }, Polygon> | null | undefined
    >,
    GeographiesInteraction<Row, { name: string }, Polygon>
  >,
  IsSame<InteractionFor<{ data: Row[] }>, never>,
] = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];

// The mistakes below must not compile. If one starts to compile, its @ts-expect-error fails the
//  test build. They are in a function that is never called, so none of them runs.
function refusedUses(
  bar: InteractionFor<BarsConfig<Row, string>>,
  config: HtmlTooltipConfig
): void {
  type Options<TConfig> = HtmlTooltipConfigFunction<InteractionFor<TConfig>>;
  const forBars: Options<BarsConfig<Row, string>> = (interaction) =>
    interaction.values.y ? config : null;

  // @ts-expect-error: the row has no such property
  const population = bar.datum.population;
  // @ts-expect-error: bars have no such dimension
  const radius = bar.values.radius;
  // @ts-expect-error: the options are for the bars of another type of row
  const forOtherRows: Options<BarsConfig<{ year: number }, string>> = forBars;
  const byValue = new VicHtmlTooltipConfigBuilder<
    BarsInteraction<Row, string>
  >()
    .anchor(({ datum }) => ({ x: datum.value, y: 0 }))
    .getConfig();
  // An anchor function for every type of interaction can be used for any of them.
  const forAll: HtmlTooltipConfig<BarsInteraction<Row, string>> = inject(
    VicHtmlTooltipConfigBuilder
  )
    .anchor(({ anchor }) => ({ ...anchor, y: 0 }))
    .getConfig();
  // @ts-expect-error: the anchor function reads the row of bars
  const byDot: HtmlTooltipConfig<InteractionFor<DotsConfig<Row>>> = byValue;
  // @ts-expect-error: the type of the datum is not known
  new VicHtmlTooltipConfigBuilder().anchor(({ datum }) => datum.value);

  // @ts-expect-error: the options are for bars
  const forDots: Options<DotsConfig<Row>> = forBars;

  // @ts-expect-error: the options are for bars
  const forLines: Options<LinesConfig<Row>> = forBars;

  // @ts-expect-error: the options are for bars
  const forAreas: Options<StackedAreaConfig<Row, string>> = forBars;

  // @ts-expect-error: the options are for bars
  const forGeographies: Options<GeographiesConfig<Row, { name: string }>> =
    forBars;

  void [population, radius, forOtherRows, forDots, forLines, forAreas];
  void [forGeographies, forAll, byDot];
}

describe('InteractionFor', () => {
  it('gives the interaction type of a config type', () => {
    expect(isTyped.every((typed) => typed)).toBeTrue();
    expect(refusedUses).toBeDefined();
  });
});
