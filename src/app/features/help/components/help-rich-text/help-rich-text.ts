import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { helpTextParts } from '../../../../shared/utils/help-text';

/** Pinta negritas y enlaces a guías del Centro de ayuda. */
@Component({
  selector: 'app-help-rich-text',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // En una sola línea: un salto de línea aquí sería un espacio antes de la puntuación.
  template: `@for (part of parts(); track $index) {@if (part.strong) {<strong>{{ part.text }}</strong>} @else if (part.link) {<a [routerLink]="part.link">{{ part.text }}</a>} @else {<span>{{ part.text }}</span>}}`,
  styles: `
    :host {
      display: contents;
    }
    strong {
      color: var(--color-text-primary);
      font-weight: var(--font-weight-semibold);
    }
    a {
      color: var(--color-primary-strong);
      text-decoration: underline;
    }
  `,
})
export class HelpRichText {
  readonly text = input.required<string>();
  protected readonly parts = computed(() => helpTextParts(this.text()));
}
