import { Signal, computed } from '@angular/core';
import { InteractionFor } from './interaction-for';
import { MarksInteraction } from './marks-interaction';

/**
 * What a template that is shown for an interaction receives. The interaction is read from a
 *  signal, so a view that is open is updated when it changes.
 */
export class InteractionTemplateContext<TInteraction> {
  constructor(private readonly interaction: Signal<TInteraction>) {}

  get $implicit(): TInteraction {
    return this.interaction();
  }
}

/** Narrows a signal of the interaction service to those of the marks component with a config. */
export function getInteractionOf<TConfig>(
  config: Signal<TConfig>,
  source: Signal<MarksInteraction | null>
): Signal<InteractionFor<TConfig> | null> {
  return computed(() => {
    const interaction = source();
    // The type of the config tells the type of the interaction; the compiler cannot check it.
    return interaction && interaction.config === config()
      ? (interaction as InteractionFor<TConfig>)
      : null;
  });
}
