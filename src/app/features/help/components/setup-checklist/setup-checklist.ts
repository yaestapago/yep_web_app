import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideCircleCheck, LucideCircleDashed } from '@lucide/angular';
import { forkJoin, map, of, switchMap } from 'rxjs';

import type { BusinessSectionKey } from '../../../../core/constants/business-section-access';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { Button, ButtonLink, Card, State, StatusChip, Table } from '../../../../shared/ui';
import { defaultDashboardRange } from '../../../../shared/ui/date-range-picker/date-range-picker';
import {
  computeNotifierStatus,
  emailNotifierStatus,
  NOTIFIER_STATUS_THRESHOLDS,
} from '../../../../shared/utils/notifier-status';
import {
  MONEY_REPORT_SOURCE_TYPES,
  MONEY_REPORT_STATUSES,
} from '../../../../shared/utils/source-event-groups';
import { BusinessAccountsApiService } from '../../../business/services/business-accounts-api.service';
import { DashboardApiService } from '../../../business/services/dashboard-api.service';
import { NotificationRoutingApiService } from '../../../notifications-routing/services/notification-routing-api.service';
import { NotifiersApiService } from '../../../notifiers/services/notifiers-api.service';
import { SourceEventsApiService } from '../../../source-events/services/source-events-api.service';
import type { HelpArticleId } from '../../content/help.models';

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
  ],
  templateUrl: './setup-checklist.html',
  styleUrl: './setup-checklist.scss',
})
export class SetupChecklist {
  private readonly document = inject(DOCUMENT);
  private readonly session = inject(AuthSessionService);
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly notifiersApi = inject(NotifiersApiService);
  private readonly dashboardApi = inject(DashboardApiService);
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

  protected readonly setup = rxResource({
    params: () => this.visibleBusinessId(),
    stream: ({ params: id }) => this.loadSetup(id),
  });

  protected readonly progress = computed(() => {
    if (!this.setup.hasValue()) return undefined;

    const completedSections = this.setup.value();
    const steps = STEPS.map((step) => ({
      ...step,
      optional: 'optional' in step && step.optional,
      done: completedSections[step.section],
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
      connected: this.notifierConnected(id),
      accounts: this.businessApi.listBankAccounts(id),
      locations: this.businessApi.listLocations(id),
      members: this.businessApi.listApprovedMembers(id),
      requests: this.businessApi.listPendingStaffRequests(id),
      routing: this.routingApi.list(),
      events: this.sourceEventsApi.list({
        // Incluye también avisos de banco de las integraciones anteriores.
        sourceTypes: [...MONEY_REPORT_SOURCE_TYPES, 'BANK_SMS', 'BANK_WEBHOOK'],
        statuses: MONEY_REPORT_STATUSES,
        limit: 1,
      }),
    }).pipe(
      map(({ connected, accounts, locations, members, requests, routing, events }) => {
        const locationIds = new Set(
          locations.locations
            .filter((location) => location.isActive)
            .map((location) => location.id),
        );

        return {
          notifiers: connected,
          accounts: accounts.bankAccounts.some(
            (account) =>
              account.isActive &&
              account.locationIds.some((locationId) => locationIds.has(locationId)),
          ),
          locations: locationIds.size > 0,
          employees: [...members.memberships, ...requests.memberships].some(
            (membership) => membership.role === 'account_staff',
          ),
          'notification-routing': routing.rules.some(
            (rule) => rule.active && !!rule.recipientPhone,
          ),
          dashboard: events.sourceEvents.length > 0,
        };
      }),
    );
  }

  private notifierConnected(id: string) {
    return this.notifiersApi.list().pipe(
      switchMap(({ notifiers }) => {
        const active = notifiers.filter((notifier) => notifier.active);
        const online = active.some(
          (notifier) => computeNotifierStatus(notifier, this.notifierThresholds).level === 'online',
        );
        if (online || !active.some((notifier) => notifier.type === 'email_gmail')) {
          return of(online);
        }

        // El correo no envía heartbeat. El Panel usa la salud del canal de Gmail.
        // La consulta usa el negocio activo en el momento de enviarse.
        if (this.visibleBusinessId() !== id) return of(false);
        return this.dashboardApi.summary(defaultDashboardRange()).pipe(
          map(({ alerts }) => {
            const channelDown = alerts.some((alert) => alert.type === 'gmail_credentials');
            return emailNotifierStatus(channelDown).level === 'online';
          }),
        );
      }),
    );
  }
}
