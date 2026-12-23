import { Directive, Input, OnChanges, OnInit } from '@angular/core';
import { Orientation, Side } from '../core/types/layout';
import { BinStrategy } from '../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-enums';
import {
  ResolvedAttributeDimension,
  ResolvedQuantitativeAttributeDimension,
} from '../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';
import { ResolvedCategoricalBins } from '../geographies/config/layers/attribute-data-layer/dimensions/categorical-bins/categorical-bins-spec';

@Directive()
export abstract class MapLegend<
  AttributeDimension extends ResolvedAttributeDimension,
>
  implements OnChanges, OnInit
{
  @Input() width: number;
  @Input() height: number;
  @Input() orientation: keyof typeof Orientation;
  @Input() valuesSide: keyof typeof Side;
  @Input() config: AttributeDimension;
  @Input() outlineColor: string;
  values: string[];
  colors: string[];
  startValueSpace: number;
  endValueSpace: number;
  largerValueSpace: number;
  leftOffset: number;
  VicValuesBin: typeof BinStrategy;

  /** Returns the numbers that the legend shows, from lowest to highest. */
  abstract getNumberValues(
    config: ResolvedQuantitativeAttributeDimension
  ): readonly number[];
  abstract getLeftOffset(values?: string[]): number;

  ngOnChanges(): void {
    this.setValues();
    this.setColors();
  }

  ngOnInit(): void {
    this.VicValuesBin = BinStrategy;
  }

  setValues(): void {
    const config: ResolvedAttributeDimension = this.config;
    if (config.binType !== BinStrategy.categorical) {
      this.setQuantitativeValues(config);
    } else {
      this.setCategoricalValues(config);
    }
  }

  setQuantitativeValues(config: ResolvedQuantitativeAttributeDimension): void {
    this.values = this.orient(this.getNumberValues(config)).map((d) =>
      config.formatValue(d)
    );
    this.setQuantitativeValueSpaces(this.values);
  }

  setCategoricalValues(config: ResolvedCategoricalBins): void {
    this.setCategoricalValueSpaces();
    this.values = this.orient(config.domain);
  }

  setColors(): void {
    this.colors = this.orient(this.config.range);
  }

  setQuantitativeValueSpaces(values: string[]): void {
    this.startValueSpace = values[0].length * 4;
    this.endValueSpace = values[values.length - 1].length * 4;
    this.largerValueSpace =
      this.startValueSpace > this.endValueSpace
        ? this.startValueSpace
        : this.endValueSpace;
    this.leftOffset = this.getLeftOffset(values);
  }

  setCategoricalValueSpaces(): void {
    this.startValueSpace = 0;
    this.endValueSpace = 0;
    this.largerValueSpace = 0;
    this.leftOffset = 0;
  }

  /** Returns the items in the order they are drawn. A vertical legend has its first item at the bottom. */
  private orient<T>(items: readonly T[]): T[] {
    return this.orientation === Orientation.vertical
      ? [...items].reverse()
      : [...items];
  }
}
