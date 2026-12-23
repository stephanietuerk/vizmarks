import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
} from '@angular/core';
import { select, Selection, Transition } from 'd3';
import {
  getBandwidth,
  PositionScale,
  requirePosition,
} from '../core/types/scale';
import { DataValue } from '../core/types/values';
import { XyAuxMarks } from '../marks';
import { RulesConfig } from './config/rules-config';
import { RulesBandPosition } from './config/rules-options';

type RulesSvgElements = 'g' | 'rule' | 'label';

/** How far into the band of its value a rule on a band scale is drawn, as a share of the bandwidth. */
const BAND_POSITION_SHARE: Record<RulesBandPosition, number> = {
  start: 0,
  center: 0.5,
  end: 1,
};

/** The type of a value, with dates told apart from other objects. */
function getValueType(value: unknown): string {
  return value instanceof Date ? 'date' : typeof value;
}

@Component({
  selector: '[vic-rules]',
  template: '',
  styleUrl: './rules.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'config.marksClass',
  },
})
export class RulesComponent<Datum extends DataValue> extends XyAuxMarks<
  Datum,
  RulesConfig<Datum>
> {
  rulesGroups: Selection<SVGGElement, Datum, SVGGElement, unknown>;
  protected elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  get class(): Record<RulesSvgElements, string> {
    return {
      g: this.config.marksClass + '-group',
      rule: this.config.marksClass + '-rule',
      label: this.config.marksClass + '-label',
    };
  }

  /** The dimension whose scale positions the rules, which crosses the direction in which they are drawn. */
  protected get ruleDimension(): 'x' | 'y' {
    return this.config.dimensions.isHorizontal ? 'y' : 'x';
  }

  /** The scale that positions the rules. */
  protected get ruleScale(): PositionScale<Datum> {
    return this.scales[this.ruleDimension];
  }

  drawMarks(): void {
    if (this.chartScalesMatchConfigOrientation()) {
      const transitionDuration = this.getTransitionDuration();
      this.drawRules(transitionDuration);
      if (this.config.labels) {
        this.drawLabels(transitionDuration);
      }
    }
  }

  drawRules(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.rulesGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, Datum>(`.${this.class.g}`)
      .data<Datum>(this.getDrawnData(), (d) => d.toString())
      .join(
        (enter) =>
          enter
            .append('g')
            .attr('class', (d, i) =>
              `${this.class.g} ${this.config.datumClass(d, i)}`.trim()
            )
            .attr('transform', (d) => this.getRuleTransform(d)),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('transform', (d) => this.getRuleTransform(d)),
        (exit) => exit.remove()
      );

    this.rulesGroups
      .selectAll<SVGLineElement, Datum>(`.${this.class.rule}`)
      .data<Datum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('line')
            .attr('class', this.class.rule)
            .attr('stroke', (d) => this.config.color(d))
            .attr('stroke-width', this.config.stroke.width)
            .attr('opacity', this.config.stroke.opacity)
            .attr('stroke-dasharray', this.config.stroke.dasharray)
            .attr('stroke-linecap', this.config.stroke.linecap)
            .attr('stroke-linejoin', this.config.stroke.linejoin)
            .attr('x1', 0)
            .attr('x2', this.getWidth())
            .attr('y1', 0)
            .attr('y2', this.getHeight()),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('x1', 0)
            .attr('x2', this.getWidth())
            .attr('y1', 0)
            .attr('y2', this.getHeight()),
        (exit) => exit.remove()
      );
  }

  drawLabels(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.rulesGroups
      .selectAll<SVGTextElement, Datum>(`.${this.class.label}`)
      .data<Datum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('text')
            .attr('class', this.class.label)
            .style('display', (d) =>
              this.config.labels.display(d) ? null : 'none'
            )
            .attr('fill', (d) => this.config.labels.color(d))
            .attr('text-anchor', this.config.labels.textAnchor)
            .attr('dominant-baseline', this.config.labels.dominantBaseline)
            .attr('x', (d) => this.getLabelX(d))
            .attr('y', (d) => this.getLabelY(d))
            .text((d) => this.config.labels.value(d)),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .style('display', (d) =>
              this.config.labels.display(d) ? null : 'none'
            )
            .attr('fill', (d) => this.config.labels.color(d))
            .attr('text-anchor', this.config.labels.textAnchor)
            .attr('dominant-baseline', this.config.labels.dominantBaseline)
            .attr('x', (d) => this.getLabelX(d))
            .attr('y', (d) => this.getLabelY(d)),
        (exit) => exit.remove()
      );
  }

  /**
   * Whether the chart's scales and the config belong together. They do not when both are updated
   *  and one arrives before the other, for example when a chart changes orientation; then nothing
   *  is drawn until they match.
   *
   * A value that the rule scale has no position for, and whose type no value in the scale's domain
   *  has, shows that they do not match. A value of a type that the domain holds, but that is not in
   *  the domain, is a value that an ordinal scale does not have, and only its rule is left out.
   */
  chartScalesMatchConfigOrientation(): boolean {
    const domainTypes = new Set(this.ruleScale.domain().map(getValueType));
    return this.config.data.every(
      (d) => this.ruleScale(d) !== undefined || domainTypes.has(getValueType(d))
    );
  }

  /** The values that the rule scale has a position for. A rule is drawn for each of them. */
  getDrawnData(): Datum[] {
    return this.config.data.filter((d) => this.ruleScale(d) !== undefined);
  }

  /**
   * The position of a rule on the rule scale. On a band scale, this is within the band of the
   *  rule's value, at the config's band position.
   */
  getRulePosition(d: Datum): number {
    return requirePosition(this.ruleScale, d, 'Rules') + this.getBandOffset();
  }

  /**
   * The distance from the start of a band to the rule, which is 0 on scales that are not ordinal.
   *  An ordinal point scale has a bandwidth of 0, so its rules sit on their values' points.
   */
  getBandOffset(): number {
    if (this.scales.kinds[this.ruleDimension] !== 'ordinal') {
      return 0;
    }
    return (
      getBandwidth(this.ruleScale) *
      BAND_POSITION_SHARE[this.config.bandPosition]
    );
  }

  getRuleTransform(d: Datum): string {
    let x;
    let y;
    if (this.config.dimensions.isHorizontal) {
      x = this.scales.x.range()[0];
      y = this.getYStart(d);
    } else {
      x = this.getXStart(d);
      y = this.scales.y.range()[0];
    }
    return `translate(${x}, ${y})`;
  }

  getXStart(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.scales.x.range()[0];
    }
    return this.getRulePosition(d);
  }

  getYStart(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.getRulePosition(d);
    }
    return this.scales.y.range()[1] - this.scales.y.range()[0];
  }

  getWidth(): number {
    if (this.config.dimensions.isHorizontal) {
      return this.scales.x.range()[1] - this.scales.x.range()[0];
    } else {
      return 0;
    }
  }

  getHeight(): number {
    if (this.config.dimensions.isHorizontal) {
      return 0;
    } else {
      return this.scales.y.range()[1] - this.scales.y.range()[0];
    }
  }

  getLabelX(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.config.labels.position(this.getXStart(d), this.getXEnd(d), d);
    }
    return this.config.labels.offset;
  }

  getLabelY(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.config.labels.offset;
    }
    return this.config.labels.position(this.getYStart(d), this.getYEnd(d), d);
  }

  getXEnd(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.scales.x.range()[1] - this.scales.x.range()[0];
    }
    return this.getRulePosition(d);
  }

  getYEnd(d: Datum): number {
    if (this.config.dimensions.isHorizontal) {
      return this.getRulePosition(d);
    }
    return this.scales.y.range()[1];
  }
}
