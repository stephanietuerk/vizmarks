import { inject } from '@angular/core';
import { Polygon } from 'geojson';
import { BarRecord } from '../bars/bar-record';
import { BarsConfig } from '../bars/config/bars-config';
import { DotsConfig } from '../dots/config/dots-config';
import { DotRecord } from '../dots/dot-record';
import { GeographiesConfig } from '../geographies/config/geographies-config';
import { GeographyRecord } from '../geographies/geography-record';
import { GroupedBarsConfig } from '../grouped-bars/config/grouped-bars-config';
import { LinesConfig } from '../lines/config/lines-config';
import { LinePointRecord } from '../lines/line-point-record';
import { StackedAreaConfig } from '../stacked-area/config/stacked-area-config';
import { StackedAreaSliceRecord } from '../stacked-area/stacked-area-slice-record';
import { StackedBarsConfig } from '../stacked-bars/config/stacked-bars-config';
import {
  HtmlTooltipConfig,
  HtmlTooltipConfigFunction,
} from '../tooltips/html-tooltip/config/html-tooltip-config';
import { VicHtmlTooltipConfigBuilder } from '../tooltips/html-tooltip/config/html-tooltip-builder';
import { MarkRecordFor } from './mark-record-for';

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
  IsSame<MarkRecordFor<BarsConfig<Row, string>>, BarRecord<Row, string>>,
  IsSame<MarkRecordFor<BarsConfig<Row, Date>>, BarRecord<Row, Date>>,
  IsSame<MarkRecordFor<GroupedBarsConfig<Row, string>>, BarRecord<Row, string>>,
  IsSame<MarkRecordFor<StackedBarsConfig<Row, string>>, BarRecord<Row, string>>,
  IsSame<
    MarkRecordFor<BarsConfig<Row, string> | null | undefined>,
    BarRecord<Row, string>
  >,
  IsSame<MarkRecordFor<DotsConfig<Row>>, DotRecord<Row>>,
  IsSame<
    MarkRecordFor<DotsConfig<Row, Date, number> | null | undefined>,
    DotRecord<Row>
  >,
  IsSame<
    MarkRecordFor<LinesConfig<Row> | null | undefined>,
    LinePointRecord<Row>
  >,
  IsSame<
    MarkRecordFor<StackedAreaConfig<Row, string>>,
    StackedAreaSliceRecord<Row, string>
  >,
  IsSame<
    MarkRecordFor<StackedAreaConfig<Row, Date> | null | undefined>,
    StackedAreaSliceRecord<Row, Date>
  >,
  IsSame<
    MarkRecordFor<GeographiesConfig<Row, { name: string }>>,
    GeographyRecord<Row, { name: string }>
  >,
  IsSame<
    MarkRecordFor<
      GeographiesConfig<Row, { name: string }, Polygon> | null | undefined
    >,
    GeographyRecord<Row, { name: string }, Polygon>
  >,
  IsSame<MarkRecordFor<{ data: Row[] }>, never>,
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
  bar: MarkRecordFor<BarsConfig<Row, string>>,
  config: HtmlTooltipConfig
): void {
  type Options<TConfig> = HtmlTooltipConfigFunction<MarkRecordFor<TConfig>>;
  const forBars: Options<BarsConfig<Row, string>> = (markRecord) =>
    markRecord.values.y ? config : null;

  // @ts-expect-error: the row has no such property
  const population = bar.datum.population;
  // @ts-expect-error: bars have no such dimension
  const radius = bar.values.radius;
  // @ts-expect-error: the options are for the bars of another type of row
  const forOtherRows: Options<BarsConfig<{ year: number }, string>> = forBars;
  const byValue = new VicHtmlTooltipConfigBuilder<BarRecord<Row, string>>()
    .anchor(({ datum }) => ({ x: datum.value, y: 0 }))
    .getConfig();
  // An anchor function for every type of mark record can be used for any of them.
  const forAll: HtmlTooltipConfig<BarRecord<Row, string>> = inject(
    VicHtmlTooltipConfigBuilder
  )
    .anchor(({ anchor }) => ({ ...anchor, y: 0 }))
    .getConfig();
  // @ts-expect-error: the anchor function reads the row of bars
  const byDot: HtmlTooltipConfig<MarkRecordFor<DotsConfig<Row>>> = byValue;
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

describe('MarkRecordFor', () => {
  it('gives the mark record type of a config type', () => {
    expect(isTyped.every((typed) => typed)).toBeTrue();
    expect(refusedUses).toBeDefined();
  });
});
