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
import { MarkRecordFor } from './mark-record-for';
import {
  ActiveMarkTemplateContext,
  getMarkRecordOf,
} from './active-mark-template-context';

/**
 * Draws a template inside the chart for the active mark of a marks component, for example, a line
 *  at the position of the mark. The active mark is the pinned mark if there is one, and otherwise
 *  the hovered mark. Takes the config of the marks component. The template receives the record of
 *  the active mark, whose `anchor` and `bounds` are in the units of the chart's SVG.
 *
 * ```html
 * <ng-container svg-elements>
 *   <svg:g vic-primary-marks-bars [config]="barsConfig" />
 *   <ng-template [vicActiveMark]="barsConfig" let-bar>
 *     <svg:line [attr.x1]="bar.anchor.x" [attr.x2]="bar.anchor.x" y1="0" y2="100" />
 *   </ng-template>
 * </ng-container>
 * ```
 *
 * Elements that can be under the pointer need the style `pointer-events: none`. Otherwise the
 *  pointer is on them and not on the marks, and the template of a hovered mark is removed.
 */
@Directive({ selector: 'ng-template[vicActiveMark]' })
export class ActiveMarkTemplateDirective<TConfig> {
  /** The config of the marks component whose active mark the template is for. */
  readonly vicActiveMark = input.required<TConfig>();

  private readonly service = inject(ChartInteractionService);
  private readonly template =
    inject<TemplateRef<ActiveMarkTemplateContext<MarkRecordFor<TConfig>>>>(
      TemplateRef
    );
  private readonly viewContainer = inject(ViewContainerRef);

  private readonly activeMark = getMarkRecordOf(
    this.vicActiveMark,
    this.service.activeMark
  );
  private open: {
    readonly markRecord: WritableSignal<MarkRecordFor<TConfig>>;
    readonly view: EmbeddedViewRef<unknown>;
  } | null = null;

  // Angular reads only the types of the parameters, to type the variable of the template.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  static ngTemplateContextGuard<TConfig>(
    _directive: ActiveMarkTemplateDirective<TConfig>,
    _context: unknown
  ): _context is ActiveMarkTemplateContext<MarkRecordFor<TConfig>> {
    return true;
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */

  constructor() {
    effect(() => {
      const markRecord = this.activeMark();
      untracked(() => this.update(markRecord));
    });
  }

  private update(markRecord: MarkRecordFor<TConfig> | null): void {
    if (!markRecord) {
      this.open?.view.destroy();
      this.open = null;
    } else if (this.open) {
      this.open.markRecord.set(markRecord);
    } else {
      const current = signal(markRecord);
      const view = this.viewContainer.createEmbeddedView(
        this.template,
        new ActiveMarkTemplateContext(current.asReadonly())
      );
      view.markForCheck();
      this.open = { markRecord: current, view };
    }
  }
}
