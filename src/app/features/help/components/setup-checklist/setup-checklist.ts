import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideCircleCheck, LucideCircleDashed } from '@lucide/angular';
import { forkJoin, map, of, switchMap } from 'rxjs';

import type { BusinessSectionKey } from '../../../../core/constants/business-section-access';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { Button, ButtonLink, Card, State, StatusChip, Table } from '../../../../shared/ui';
import type { SourceEvent } from '../../../../shared/models/source-event.models';
import {
  computeNotifierStatus,
  NOTIFIER_STATUS_THRESHOLDS,
} from '../../../../shared/utils/notifier-status';
import { MONEY_REPORT_SOURCE_TYPES } from '../../../../shared/utils/source-event-groups';
import { BusinessAccountsApiService } from '../../../business/services/business-accounts-api.service';
import { NotificationRoutingApiService } from '../../../notifications-routing/services/notification-routing-api.service';
import { NotifiersApiService } from '../../../notifiers/services/notifiers-api.service';
import { SourceEventsApiService } from '../../../source-events/services/source-events-api.service';
import { HelpVideo } from '../help-video/help-video';
import type { HelpArticleId } from '../../content/help.models';

// El API permite filtrar por origen y estado, pero no por notificador o cuenta resuelta.
const PAYMENT_LOOKUP_LIMIT = 100;

function isLinkedBankPayment(event: SourceEvent): boolean {
  const amount = event.normalized?.amount;
  return (
    event.status === 'processed' &&
    !!event.linkedTransactionId &&
    typeof amount === 'number' &&
    Number.isFinite(amount) &&
    amount > 0 &&
    !!(event.reportedBankAccountId || event.normalized?.reportedBankAccountId)
  );
}

function phoneDigits(phone: string | undefined): string {
  return phone?.replace(/\D/g, '') ?? '';
}

interface SetupStep {
  section: BusinessSectionKey;
  label: string;
  action: string;
  guide: HelpArticleId;
  optional?: boolean;
}

const STEPS = [
  {
    section: 'notifiers',
    label: 'Notificador conectado',
    action: 'Ir a Notificadores',
    guide: 'notificador-correo',
  },
  {
    section: 'accounts',
    label: 'Cuenta bancaria asociada a una sede',
    action: 'Ir a Cuentas bancarias',
    guide: 'cuentas-bancarias',
  },
  { section: 'locations', label: 'Sede creada', action: 'Ir a Sedes', guide: 'sedes' },
  {
    section: 'employees',
    label: 'Equipo invitado',
    action: 'Ir a Empleados',
    guide: 'empleados-y-roles',
    optional: true,
  },
  {
    section: 'notification-routing',
    label: 'Avisos por WhatsApp configurados',
    action: 'Ir a Alertas WhatsApp',
    guide: 'avisos-whatsapp',
  },
  {
    section: 'dashboard',
    label: 'Primer pago recibido',
    action: 'Ir al Panel de control',
    guide: 'panel-de-control',
  },
] as const satisfies SetupStep[];

@Component({
  selector: 'app-setup-checklist',
  imports: [
    RouterLink,
    Button,
    ButtonLink,
    Card,
    State,
    StatusChip,
    Table,
    LucideCircleCheck,
    LucideCircleDashed,
    HelpVideo,
  ],
  templateUrl: './setup-checklist.html',
  styleUrl: './setup-checklist.scss',
})
export class SetupChecklist {
  private readonly document = inject(DOCUMENT);
  private readonly session = inject(AuthSessionService);
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly notifiersApi = inject(NotifiersApiService);
  private readonly routingApi = inject(NotificationRoutingApiService);
  private readonly sourceEventsApi = inject(SourceEventsApiService);
  private readonly notifierThresholds = inject(NOTIFIER_STATUS_THRESHOLDS);

  readonly businessId = input.required<string | null>();

  // Notificadores, enrutamiento y eventos usan el negocio activo a través del interceptor.
  private readonly ownerBusinessId = computed(() => {
    const id = this.businessId();
    const membership = this.session.activeMembership();
    return id &&
      id === this.session.activeBusinessAccountId() &&
      membership?.businessAccountId === id &&
      membership.role === 'account_owner'
      ? id
      : undefined;
  });

  private readonly dismissed = linkedSignal(() => {
    const id = this.ownerBusinessId();
    if (!id) return false;

    try {
      return this.document.defaultView?.localStorage.getItem(this.storageKey(id)) === 'true';
    } catch {
      return false;
    }
  });

  protected readonly visibleBusinessId = computed(() =>
    this.dismissed() ? undefined : this.ownerBusinessId(),
  );

  /** Video explicativo arriba de los pasos, hasta que el dueño toque «Ya lo vi». */
  protected readonly explainer = {
    src: '/assets/help/yep-explicativo.mp4',
    captions: '/assets/help/yep-explicativo.es.vtt',
    poster: '/assets/help/yep-explicativo-poster.jpg',
  };

  protected readonly explainerSeen = linkedSignal(() => {
    const id = this.ownerBusinessId();
    if (!id) return true;

    try {
      return this.document.defaultView?.localStorage.getItem(this.explainerKey(id)) === 'true';
    } catch {
      return false;
    }
  });

  protected markExplainerSeen(): void {
    const id = this.ownerBusinessId();
    if (id) {
      try {
        this.document.defaultView?.localStorage.setItem(this.explainerKey(id), 'true');
      } catch {
        // Sin almacenamiento, se oculta durante esta visita.
      }
    }
    this.explainerSeen.set(true);
  }

  private explainerKey(id: string): string {
    return `yep:explainer-seen:${id}`;
  }

  protected readonly setup = rxResource({
    params: () => this.visibleBusinessId(),
    stream: ({ params: id }) => this.loadSetup(id),
  });

  protected readonly progress = computed(() => {
    if (!this.setup.hasValue()) return undefined;

    const { completedSections, emailUnconfirmed } = this.setup.value();
    const steps = STEPS.map((step) => ({
      ...step,
      label:
        step.section === 'notifiers' && emailUnconfirmed ? 'Reenvío de correo' : step.label,
      optional: 'optional' in step && step.optional,
      done: completedSections[step.section],
      pendingLabel:
        step.section === 'notifiers' && emailUnconfirmed ? 'Por comprobar' : 'Pendiente',
    }));
    const count = steps.filter((step) => step.done).length;
    return {
      steps,
      label: `${count} de ${steps.length}`,
      complete: count === steps.length,
      canDismiss: steps.every((step) => step.done || step.optional),
    };
  });

  protected dismiss(): void {
    const id = this.visibleBusinessId();
    if (!id || !this.progress()?.canDismiss) return;

    try {
      this.document.defaultView?.localStorage.setItem(this.storageKey(id), 'true');
    } catch {
      // Si el navegador bloquea el almacenamiento, se oculta durante esta visita.
    }
    this.dismissed.set(true);
  }

  private storageKey(id: string): string {
    return `yep:setup-checklist:dismissed:${id}`;
  }

  private loadSetup(id: string) {
    return forkJoin({
      notifier: this.notifierSetup(id),
      accounts: this.businessApi.listBankAccounts(id),
      locations: this.businessApi.listLocations(id),
      members: this.businessApi.listApprovedMembers(id),
      requests: this.businessApi.listPendingStaffRequests(id),
      routing: this.routingApi.list(),
      events: this.sourceEventsApi.list({
        // Incluye también avisos de banco de las integraciones anteriores.
        sourceTypes: [...MONEY_REPORT_SOURCE_TYPES, 'BANK_SMS', 'BANK_WEBHOOK'],
        status: 'processed',
        limit: PAYMENT_LOOKUP_LIMIT,
      }),
    }).pipe(
      map(({ notifier, accounts, locations, members, requests, routing, events }) => {
        const locationIds = new Set(
          locations.locations
            .filter((location) => location.isActive)
            .map((location) => location.id),
        );

        const activeAccounts = accounts.bankAccounts.filter((account) => account.isActive);
        const whatsappConfigured = routing.rules.some((rule) => {
          const phone = phoneDigits(rule.recipientPhone);
          return (
            rule.active &&
            !!phone &&
            members.memberships.some(
              (member) =>
                (!rule.recipientUserId || rule.recipientUserId === member.userId) &&
                phoneDigits(member.cellphoneNumber) === phone,
            ) &&
            activeAccounts.some(
              (account) =>
                account.bankId === rule.bankId &&
                (!rule.bankAccountIds?.length || rule.bankAccountIds.includes(account.id)),
            )
          );
        });

        return {
          emailUnconfirmed: notifier.emailUnconfirmed,
          completedSections: {
            notifiers: notifier.connected,
            accounts: activeAccounts.some((account) =>
              account.locationIds.some((locationId) => locationIds.has(locationId)),
            ),
            locations: locationIds.size > 0,
            employees: [...members.memberships, ...requests.memberships].some(
              (membership) => membership.role === 'account_staff',
            ),
            'notification-routing': whatsappConfigured,
            dashboard: notifier.emailConfirmed || events.sourceEvents.some(isLinkedBankPayment),
          },
        };
      }),
    );
  }

  private notifierSetup(id: string) {
    return this.notifiersApi.list().pipe(
      switchMap(({ notifiers }) => {
        const active = notifiers.filter((notifier) => notifier.active);
        const connected = active.some(
          (notifier) =>
            notifier.type !== 'email_gmail' &&
            computeNotifierStatus(notifier, this.notifierThresholds).level === 'online',
        );
        const emailIds = new Set(
          active.filter((notifier) => notifier.type === 'email_gmail').map(({ id }) => id),
        );
        // Los eventos se consultan con el negocio activo en el momento de enviarse.
        if (connected || emailIds.size === 0 || this.visibleBusinessId() !== id) {
          return of({ connected, emailConfirmed: false, emailUnconfirmed: false });
        }

        return this.sourceEventsApi.list({
          sourceType: 'EMAIL_GMAIL',
          status: 'processed',
          limit: PAYMENT_LOOKUP_LIMIT,
        }).pipe(
          map(({ sourceEvents }) => {
            const emailConfirmed = sourceEvents.some(
              (event) => !!event.notifierId && emailIds.has(event.notifierId) && isLinkedBankPayment(event),
            );
            return { connected: emailConfirmed, emailConfirmed, emailUnconfirmed: !emailConfirmed };
          }),
        );
      }),
    );
  }
}
