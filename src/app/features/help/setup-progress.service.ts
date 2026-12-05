import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, forkJoin, map, of, switchMap } from 'rxjs';

import type { BusinessSectionKey } from '../../core/constants/business-section-access';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { BillingStatusService } from '../../core/services/billing-status.service';
import type { SourceEvent } from '../../shared/models/source-event.models';
import {
  computeNotifierStatus,
  NOTIFIER_STATUS_THRESHOLDS,
} from '../../shared/utils/notifier-status';
import { MONEY_REPORT_SOURCE_TYPES } from '../../shared/utils/source-event-groups';
import { BusinessAccountsApiService } from '../business/services/business-accounts-api.service';
import { NotificationRoutingApiService } from '../notifications-routing/services/notification-routing-api.service';
import { NotifiersApiService } from '../notifiers/services/notifiers-api.service';
import { SourceEventsApiService } from '../source-events/services/source-events-api.service';
import type { HelpArticleId } from './content/help.models';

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
  description?: string;
  optional?: boolean;
}

interface SetupStepStatus extends SetupStep {
  done: boolean;
  pendingLabel: string;
}

interface SetupProgress {
  steps: SetupStepStatus[];
  done: number;
  total: number;
  pending: number;
  next: SetupStepStatus | undefined;
  optionalPending: boolean;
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
    description: 'Para que tu equipo sepa que llegó el pago sin preguntarte.',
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

@Injectable({ providedIn: 'root' })
export class SetupProgressService {
  private readonly session = inject(AuthSessionService);
  private readonly billing = inject(BillingStatusService);
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly notifiersApi = inject(NotifiersApiService);
  private readonly routingApi = inject(NotificationRoutingApiService);
  private readonly sourceEventsApi = inject(SourceEventsApiService);
  private readonly notifierThresholds = inject(NOTIFIER_STATUS_THRESHOLDS);

  readonly businessId = computed(() => {
    const id = this.session.activeBusinessAccountId();
    const membership = this.session.activeMembership();
    if (!id || membership?.businessAccountId !== id || membership.role !== 'account_owner') {
      return undefined;
    }

    // Espera el estado de cobro para no activar un 402 desde el menú o Inicio.
    return this.billing.isExempt() || (this.billing.status() && !this.billing.isBlocked())
      ? id
      : undefined;
  });

  private readonly setup = rxResource({
    // Un cambio de negocio o de permisos también debe cancelar la consulta en curso.
    params: () => ({ id: this.businessId() }),
    stream: ({ params: { id } }) => (id ? this.loadSetup(id) : of(undefined)),
  });

  readonly error = this.setup.error;

  private readonly current = computed<SetupProgress | undefined>(() => {
    if (!this.setup.hasValue()) return undefined;

    const { id, completedSections, emailUnconfirmed } = this.setup.value();
    if (id !== this.businessId()) return undefined;
    const steps = STEPS.map((step) => ({
      ...step,
      label: step.section === 'notifiers' && emailUnconfirmed ? 'Reenvío de correo' : step.label,
      optional: 'optional' in step && step.optional,
      done: completedSections[step.section],
      pendingLabel:
        step.section === 'notifiers' && emailUnconfirmed ? 'Por comprobar' : 'Pendiente',
    }));
    const required = steps.filter((step) => !step.optional);
    const done = required.filter((step) => step.done).length;
    const next = required.find((step) => !step.done);
    return {
      steps,
      done,
      total: required.length,
      pending: required.length - done,
      next,
      optionalPending: steps.some((step) => step.optional && !step.done),
    };
  });

  // Si falla una recarga, conserva el último conteo de este negocio hasta tener datos nuevos.
  readonly progress = linkedSignal<
    { businessId: string | undefined; current: SetupProgress | undefined },
    SetupProgress | undefined
  >({
    source: () => ({ businessId: this.businessId(), current: this.current() }),
    computation: ({ businessId, current }, previous) =>
      businessId && previous?.source.businessId === businessId
        ? current ?? previous.value
        : current,
  }).asReadonly();

  readonly pending = computed(() => this.progress()?.pending ?? 0);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.refresh());
  }

  refresh(): void {
    if (this.businessId()) this.setup.reload();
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
          id,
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
        if (connected || emailIds.size === 0 || this.businessId() !== id) {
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

