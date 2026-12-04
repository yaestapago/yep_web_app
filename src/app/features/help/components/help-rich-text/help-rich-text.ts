import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { helpTextParts } from '../../../../shared/utils/help-text';

/** Pinta un texto de ayuda con `**negrita**` como `<strong>`, sin `innerHTML`. */
@Component({
  selector: 'app-help-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // En una sola línea: un salto de línea aquí sería un espacio antes de la puntuación.
  template: `@for (part of parts(); track $index) {@if (part.strong) {<strong>{{ part.text }}</strong>} @else {<span>{{ part.text }}</span>}}`,
  styles: `
    :host {
      display: contents;
    }
    strong {
      color: var(--color-text-primary);
      font-weight: var(--font-weight-semibold);
    }
  `,
})
export class HelpRichText {
  readonly text = input.required<string>();
  protected readonly parts = computed(() => helpTextParts(this.text()));
}
