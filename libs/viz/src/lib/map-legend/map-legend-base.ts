import { Directive, Input, OnChanges, OnInit } from '@angular/core';
import { Orientation, Side } from '../core/types/layout';
import { AttributeScale } from '../core/types/scale';
import { ValueUtilities } from '../core/utilities/values';
import { BinStrategy } from '../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-enums';
import { VicAttributeDataDimensionConfig } from '../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-types';
import { CalculatedBinsAttributeDataDimension } from '../geographies/config/layers/attribute-data-layer/dimensions/calculated-bins/calculated-bins';

/** The scale of any bin type's attribute dimension, whose values are either numbers or categories. */
export type MapLegendScale =
  AttributeScale<number, string> | AttributeScale<string, string>;

@Directive()
export abstract class MapLegend<
  Datum,
  AttributeDimensionConfig extends VicAttributeDataDimensionConfig<Datum>,
  Scale extends MapLegendScale = MapLegendScale,
>
  implements OnChanges, OnInit
{
  @Input() width: number;
  @Input() height: number;
  @Input() orientation: keyof typeof Orientation;
  @Input() valuesSide: keyof typeof Side;
  @Input() scale: Scale;
  @Input() config: AttributeDimensionConfig;
  @Input() outlineColor: string;
  values: string[];
  colors: string[];
  startValueSpace: number;
  endValueSpace: number;
  largerValueSpace: number;
  leftOffset: number;
  VicValuesBin: typeof BinStrategy;

  abstract getValuesFromScale(): string[] | number[];
  abstract getLeftOffset(values?: string[]): number;

  ngOnChanges(): void {
    this.setValues();
    this.setColors();
  }

  ngOnInit(): void {
    this.VicValuesBin = BinStrategy;
  }

  setValues(): void {
    if (this.config.binType !== BinStrategy.categorical) {
      this.setQuantitativeValues();
    } else {
      this.setCategoricalValues();
    }
  }

  setQuantitativeValues(): void {
    let values = this.getValuesFromScale() as number[];
    if (this.orientation === Orientation.vertical) {
      values = values.slice().reverse();
    }
    this.values = values.map((d) =>
      ValueUtilities.d3Format(
        d,
        (this.config as CalculatedBinsAttributeDataDimension<Datum>)
          .formatSpecifier
      )
    );
    this.setQuantitativeValueSpaces(this.values);
  }

  setCategoricalValues(): void {
    let values = this.getValuesFromScale() as string[];
    if (this.orientation === Orientation.vertical) {
      values = values.slice().reverse();
    }
    this.setCategoricalValueSpaces();
    this.values = values;
  }

  setColors(): void {
    this.colors = this.config.range;
    if (this.orientation === Orientation.vertical) {
      this.colors = this.colors.slice().reverse();
    }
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
}
