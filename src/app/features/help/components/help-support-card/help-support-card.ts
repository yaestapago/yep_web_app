import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideMessageCircle } from '@lucide/angular';

import { ButtonLink } from '../../../../shared/ui/button/button-link';
import { Card } from '../../../../shared/ui/card/card';
import { helpSupportWhatsappUrl } from '../../help-support';

/** Último recurso del Centro de ayuda: escribir a soporte por WhatsApp. */
@Component({
  selector: 'app-help-support-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonLink, Card, LucideMessageCircle],
  template: `
    <yep-card>
      <div class="support">
        <div class="support__text">
          <h2 class="support__title">¿No encontraste lo que buscabas?</h2>
          <p class="support__subtitle">
            Escríbenos por WhatsApp y te ayudamos. Cuéntanos qué intentabas hacer.
          </p>
        </div>
      <a
        yepButton
        variant="secondary"
        size="sm"
        target="_blank"
        rel="noopener noreferrer"
        data-cy="help-support-link"
        [href]="supportUrl()"
      >
        <svg lucideMessageCircle aria-hidden="true"></svg>
        Escribir a soporte
      </a>
      </div>
    </yep-card>
  `,
  styles: `
    .support {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3) var(--space-4);
      justify-content: space-between;
    }
    .support__text {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .support__title {
      color: var(--color-text-primary);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      line-height: 1.35;
      margin: 0;
    }
    .support__subtitle {
      color: var(--color-text-secondary);
      font-size: var(--font-size-sm);
      line-height: 1.45;
      margin: 0;
    }
  `,
})
export class HelpSupportCard {
  /** Guía que el cliente estaba leyendo (va en el mensaje para soporte). */
  readonly articleTitle = input<string | null>(null);
  protected readonly supportUrl = computed(() => helpSupportWhatsappUrl(this.articleTitle()));
}
