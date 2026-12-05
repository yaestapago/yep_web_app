import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCircleCheck, LucideCircleDashed } from '@lucide/angular';

import { Banner, Button, ButtonLink, Card, State, StatusChip } from '../../../../shared/ui';
import {
  EMAIL_NOTIFIER_VIDEO,
  EMPLOYEES_VIDEO,
  EXPLAINER_VIDEO,
  WHATSAPP_ALERTS_VIDEO,
  type HelpVideoAsset,
} from '../../content/help-videos';
import { SetupProgressService } from '../../setup-progress.service';
import { HelpVideoDisclosure } from '../help-video-disclosure/help-video-disclosure';

@Component({
  selector: 'app-setup-checklist',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    Banner,
    Button,
    ButtonLink,
    Card,
    State,
    StatusChip,
    LucideCircleCheck,
    LucideCircleDashed,
    HelpVideoDisclosure,
  ],
  templateUrl: './setup-checklist.html',
  styleUrl: './setup-checklist.scss',
})
export class SetupChecklist {
  private readonly document = inject(DOCUMENT);
  protected readonly setup = inject(SetupProgressService);
  readonly businessId = input.required<string | null>();

  private readonly ownerBusinessId = computed(() => {
    const id = this.setup.businessId();
    return id === this.businessId() ? id : undefined;
  });

  private readonly dismissed = linkedSignal(() => {
    const id = this.ownerBusinessId();
    return !!id && this.isStored(this.dismissedKey(id));
  });

  protected readonly visibleBusinessId = computed(() =>
    this.dismissed() ? undefined : this.ownerBusinessId(),
  );

  protected readonly progress = this.setup.progress;
  readonly hasNextStep = computed(() => !!this.visibleBusinessId() && !!this.progress()?.next);

  protected readonly explainer = EXPLAINER_VIDEO;
  /** Video corto por paso; se ofrece en línea junto a «¿Cómo se hace?». */
  protected readonly stepVideos: Partial<Record<string, HelpVideoAsset>> = {
    notifiers: EMAIL_NOTIFIER_VIDEO,
    employees: EMPLOYEES_VIDEO,
    'notification-routing': WHATSAPP_ALERTS_VIDEO,
  };

  protected readonly explainerSeen = linkedSignal(() => {
    const id = this.ownerBusinessId();
    return !!id && this.isStored(this.explainerKey(id));
  });

  // Al terminar la configuración, el video queda disponible en su fila compacta.
  private readonly requiredComplete = computed(() => this.progress()?.pending === 0);
  protected readonly explainerExpanded = linkedSignal(() => {
    const complete = this.requiredComplete();
    return !!this.ownerBusinessId() && !complete && !this.explainerSeen();
  });

  protected setExplainerExpanded(expanded: boolean): void {
    this.explainerExpanded.set(expanded);
    const id = this.ownerBusinessId();
    if (!expanded && id) {
      this.store(this.explainerKey(id));
      this.explainerSeen.set(true);
    }
  }

  protected dismiss(): void {
    const id = this.visibleBusinessId();
    if (id && this.requiredComplete()) {
      this.store(this.dismissedKey(id));
      this.dismissed.set(true);
    }
  }

  private dismissedKey(id: string): string {
    return `yep:setup-checklist:dismissed:${id}`;
  }

  private explainerKey(id: string): string {
    return `yep:explainer-seen:${id}`;
  }

  private isStored(key: string): boolean {
    try {
      return this.document.defaultView?.localStorage.getItem(key) === 'true';
    } catch {
      return false;
    }
  }

  private store(key: string): void {
    try {
      this.document.defaultView?.localStorage.setItem(key, 'true');
    } catch {
      // El estado de la visita se conserva en memoria.
    }
  }
}
