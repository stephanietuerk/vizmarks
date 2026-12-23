import {
  Directive,
  EmbeddedViewRef,
  TemplateRef,
  ViewContainerRef,
  WritableSignal,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { ChartInteractionService } from './chart-interaction.service';
import { InteractionFor } from './interaction-for';
import {
  InteractionTemplateContext,
  getInteractionOf,
} from './interaction-template-context';

/**
 * Draws a template inside the chart while the pointer is on a datum of a marks component, for
 *  example, a line at the position of the datum. Takes the config of the marks component. The
 *  template receives the interaction, whose `anchor` and `bounds` are in the units of the chart's SVG.
 *
 * ```html
 * <ng-container svg-elements>
 *   <svg:g vic-primary-marks-bars [config]="barsConfig" />
 *   <ng-template [vicInteraction]="barsConfig" let-bar>
 *     <svg:line [attr.x1]="bar.anchor.x" [attr.x2]="bar.anchor.x" y1="0" y2="100" />
 *   </ng-template>
 * </ng-container>
 * ```
 *
 * Elements that can be under the pointer need the style `pointer-events: none`. Otherwise the
 *  pointer is on them and not on the marks, and the template is removed.
 */
@Directive({ selector: 'ng-template[vicInteraction]' })
export class InteractionTemplateDirective<TConfig> {
  /** The config of the marks component whose interactions are drawn. */
  readonly vicInteraction = input.required<TConfig>();

  private readonly service = inject(ChartInteractionService);
  private readonly template =
    inject<TemplateRef<InteractionTemplateContext<InteractionFor<TConfig>>>>(
      TemplateRef
    );
  private readonly viewContainer = inject(ViewContainerRef);

  private readonly hovered = getInteractionOf(
    this.vicInteraction,
    this.service.hovered
  );
  private open: {
    readonly interaction: WritableSignal<InteractionFor<TConfig>>;
    readonly view: EmbeddedViewRef<unknown>;
  } | null = null;

  // Angular reads only the types of the parameters, to type the variable of the template.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  static ngTemplateContextGuard<TConfig>(
    _directive: InteractionTemplateDirective<TConfig>,
    _context: unknown
  ): _context is InteractionTemplateContext<InteractionFor<TConfig>> {
    return true;
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */

  constructor() {
    effect(() => {
      const interaction = this.hovered();
      untracked(() => this.update(interaction));
    });
  }

  private update(interaction: InteractionFor<TConfig> | null): void {
    if (!interaction) {
      this.open?.view.destroy();
      this.open = null;
    } else if (this.open) {
      this.open.interaction.set(interaction);
    } else {
      const current = signal(interaction);
      const view = this.viewContainer.createEmbeddedView(
        this.template,
        new InteractionTemplateContext(current.asReadonly())
      );
      view.markForCheck();
      this.open = { interaction: current, view };
    }
  }
}
