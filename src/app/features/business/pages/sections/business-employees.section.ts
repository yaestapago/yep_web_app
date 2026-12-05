import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideBell,
  LucideCalendarClock,
  LucideClipboardCheck,
  LucideClipboardCopy,
  LucideLoaderCircle,
  LucideSettings,
  LucideTrash2,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import * as QRCode from 'qrcode';
import { finalize } from 'rxjs';

import { AskZaira } from '../../../assistant/components/ask-zaira/ask-zaira';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { BusinessMembershipRole, SectionAccess } from '../../../../shared/models/auth.models';
import type { BankAccount, BusinessLocation } from '../../../../shared/models/bank-account.models';
import type { UpdateSourceEventAccessRequest } from '../../../../shared/models/business-account.models';
import type { ApprovedMember } from '../../../../shared/models/schedule.models';
import { Alert } from '../../../../shared/ui/alert/alert';
import { Avatar } from '../../../../shared/ui/avatar/avatar';
import { Button } from '../../../../shared/ui/button/button';
import { Card } from '../../../../shared/ui/card/card';
import { CheckGroup } from '../../../../shared/ui/check-group/check-group';
import { CheckOption } from '../../../../shared/ui/check-group/check-option';
import { Checkbox } from '../../../../shared/ui/checkbox/checkbox';
import { IconButton } from '../../../../shared/ui/icon-button/icon-button';
import { Menu } from '../../../../shared/ui/menu/menu';
import { MenuItem } from '../../../../shared/ui/menu/menu-item';
import { Modal } from '../../../../shared/ui/modal/modal';
import { NotificationModalService } from '../../../../shared/ui/notification-modal/notification-modal.service';
import { Select, type SelectOption } from '../../../../shared/ui/select/select';
import { State } from '../../../../shared/ui/state/state';
import { StatusChip } from '../../../../shared/ui/status-chip/status-chip';
import { Table } from '../../../../shared/ui/table/table';
import { httpErrorMessage } from '../../../../shared/utils/http-error-message';
import { BusinessAccountsApiService } from '../../services/business-accounts-api.service';
import { HelpTip } from '../../../../shared/ui/help-tip/help-tip';
import { HelpVideoDisclosure } from '../../../help/components/help-video-disclosure/help-video-disclosure';
import { EMPLOYEES_VIDEO } from '../../../help/content/help-videos';

const DIRECT_ACCOUNT_FILTER_PREFIX = 'direct-account:';

/** Topes que se ofrecen por filtro (llave o cuenta directa) en "Cuentas y llaves visibles". */
const ACCESS_LIMIT_CHOICES = [5, 10, 20];
const ALL_PAYMENTS = 'all';

const DEFAULT_SECTION_ACCESS: SectionAccess = {
  dashboard: true,
  businessData: false,
  reports: false,
  dashboardSummary: true,
  dashboardIncomeTable: false,
  dashboardCharts: false,
  dashboardSystemStatus: true,
  dashboardTotalAmount: false,
  dashboardEvents: true,
  dashboardReceived: true,
  dashboardPending: true,
  dashboardRejected: true,
};

/**
 * Empleados del negocio: lista de miembros aprobados con altas, edición de rol
 * y sedes, y baja (revocación). También comparte el código/QR de registro.
 */
@Component({
  selector: 'app-business-employees-section',
  imports: [
    HelpTip,
    HelpVideoDisclosure,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    Alert,
    AskZaira,
    Avatar,
    Button,
    Card,
    CheckGroup,
    CheckOption,
    Checkbox,
    IconButton,
    Menu,
    MenuItem,
    Modal,
    Select,
    State,
    StatusChip,
    Table,
    LucideClipboardCheck,
    LucideClipboardCopy,
    LucideLoaderCircle,
    LucideSettings,
    LucideTrash2,
    LucideUserPlus,
    LucideUsers,
  ],
  templateUrl: './business-employees.section.html',
  styleUrls: ['./business-sections.scss', './business-employees.section.scss'],
})
export class BusinessEmployeesSection implements OnInit {
  protected readonly employeesVideo = EMPLOYEES_VIDEO;
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly session = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly notifications = inject(NotificationModalService);

  readonly businessId = this.session.activeBusinessAccountId;
  readonly membership = this.session.activeMembership;
  readonly account = computed(() => this.membership()?.businessAccount ?? null);
  readonly businessName = computed(() => this.account()?.name?.trim() || 'Negocio sin nombre');
  readonly members = signal<ApprovedMember[]>([]);
  readonly locations = signal<BusinessLocation[]>([]);
  readonly bankAccounts = signal<BankAccount[]>([]);
  readonly loading = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly inviteOpen = signal(false);
  readonly linkCopied = signal(false);
  readonly qrDataUrl = signal('');
  readonly qrError = signal('');

  // Edición de rol y sedes de un miembro existente.
  readonly editOpen = signal(false);
  readonly savingEdit = signal(false);
  readonly editingMember = signal<ApprovedMember | null>(null);
  readonly selectedLocationIds = signal<string[]>([]);
  readonly actingId = signal<string | null>(null);
  readonly accessOpen = signal(false);
  readonly savingAccess = signal(false);
  readonly accessMember = signal<ApprovedMember | null>(null);
  readonly selectedAccessBankAccountIds = signal<string[]>([]);
  readonly selectedAccessBreBKeys = signal<string[]>([]);
  /** Tope de pagos visibles por filtro marcado; sin entrada = todos. */
  readonly selectedAccessLimits = signal<Record<string, number>>({});
  readonly accessLimitOptions: readonly SelectOption[] = [
    { id: ALL_PAYMENTS, label: 'Todos los pagos' },
    ...ACCESS_LIMIT_CHOICES.map((limit) => ({ id: String(limit), label: `Últimos ${limit}` })),
  ];

  // Apartados de la aplicación (modal separado, ícono de engranaje).
  readonly sectionAccessOpen = signal(false);
  readonly savingSectionAccess = signal(false);
  readonly sectionAccessMember = signal<ApprovedMember | null>(null);
  readonly selectedSectionAccess = signal<SectionAccess>(DEFAULT_SECTION_ACCESS);

  /** Iconos de las acciones de fila (yep-icon-button con icono libre). */
  protected readonly scheduleIcon = LucideCalendarClock;
  protected readonly accessIcon = LucideBell;

  readonly roleOptions: readonly SelectOption[] = [
    { id: 'account_staff', label: 'Staff' },
    { id: 'account_owner', label: 'Propietario' },
  ];

  readonly canManage = computed(
    () =>
      this.session.activeMembership()?.role === 'account_owner' ||
      this.session.user()?.globalRole === 'account_su',
  );

  readonly editForm = this.fb.group({
    role: ['account_staff' as BusinessMembershipRole, [Validators.required]],
  });

  readonly shareCode = computed(() => {
    const id = this.businessId();
    return id ? id.slice(-6).toUpperCase() : '';
  });

  readonly registrationLink = computed(() => {
    const code = this.shareCode();
    if (!code) {
      return '';
    }
    const origin = globalThis.location?.origin ?? '';
    const params = new URLSearchParams({
      code,
      businessName: this.businessName(),
    });
    return `${origin}/register?${params.toString()}`;
  });

  readonly registrationPath = computed(() => {
    const code = this.shareCode();
    if (!code) {
      return '';
    }
    const params = new URLSearchParams({
      code,
      businessName: this.businessName(),
    });
    return `/register?${params.toString()}`;
  });

  private qrGeneration = 0;

  constructor() {
    effect(() => {
      const link = this.registrationLink();
      const generation = ++this.qrGeneration;
      this.qrDataUrl.set('');
      this.qrError.set('');

      if (!link) {
        return;
      }

      void QRCode.toDataURL(link, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 220,
        color: {
          dark: '#102a2cff',
          light: '#ffffffff',
        },
      })
        .then((dataUrl) => {
          if (generation === this.qrGeneration) {
            this.qrDataUrl.set(dataUrl);
          }
        })
        .catch(() => {
          if (generation === this.qrGeneration) {
            this.qrError.set('No se pudo generar el QR.');
          }
        });
    });
  }

  ngOnInit(): void {
    this.load();
    this.loadLocations();
    this.loadBankAccounts();
  }

  load(): void {
    const businessId = this.businessId();
    if (!businessId) {
      return;
    }
    this.loading.set(true);
    this.message.set('');
    this.businessApi
      .listApprovedMembers(businessId)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => this.members.set(response.memberships),
        error: (error) => this.handleError(error),
      });
  }

  loadLocations(): void {
    const businessId = this.businessId();
    if (!businessId) {
      return;
    }
    this.businessApi
      .listLocations(businessId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.locations.set(response.locations),
        error: () => this.locations.set([]),
      });
  }

  loadBankAccounts(onLoaded?: () => void): void {
    const businessId = this.businessId();
    if (!businessId) {
      onLoaded?.();
      return;
    }
    this.businessApi
      .listBankAccounts(businessId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.bankAccounts.set(response.bankAccounts);
          onLoaded?.();
        },
        error: () => {
          this.bankAccounts.set([]);
          onLoaded?.();
        },
      });
  }

  employeeLabel(member: ApprovedMember): string {
    const name = [member.firstName, member.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    return (
      name ||
      member.email ||
      member.identificationNumber ||
      'Empleado sin datos'
    );
  }

  contactLabel(member: ApprovedMember): string {
    return member.cellphoneNumber ?? member.email ?? member.identificationNumber ?? '';
  }

  roleLabel(member: ApprovedMember): string {
    return member.role === 'account_owner' ? 'Propietario' : 'Staff';
  }

  locationNames(member: ApprovedMember): string {
    if (!member.locationIds?.length) {
      return 'Todas las sedes';
    }
    const names = member.locationIds.map(
      (id) => this.locations().find((location) => location.id === id)?.name ?? id,
    );
    return names.join(', ');
  }

  selectableBankAccounts(): BankAccount[] {
    return this.bankAccounts().filter((account) => account.isActive);
  }

  accessSummary(member: ApprovedMember): string {
    const access = member.sourceEventAccess;
    if (access?.enabled === false) {
      return 'Sin acceso al panel de control';
    }
    if (!access?.bankAccountIds.length && !access?.allowedBreBKeys.length) {
      return 'Todas las cuentas y llaves';
    }
    const accountCount = access?.bankAccountIds.length || this.selectableBankAccounts().length;
    if (!access?.allowedBreBKeys.length) {
      return `${accountCount} cuenta(s), todas las llaves`;
    }
    const summary = `${accountCount} cuenta(s), ${access.allowedBreBKeys.length} filtro(s)`;
    const limits = (access.filterLimits ?? []).map(
      ({ filter, limit }) =>
        `${filter.startsWith(DIRECT_ACCOUNT_FILTER_PREFIX) ? 'directa' : filter}: últimos ${limit}`,
    );
    return limits.length > 0 ? `${summary} (${limits.join(', ')})` : summary;
  }

  accessLimitValue(key: string): string {
    const limit = this.selectedAccessLimits()[key];
    return limit ? String(limit) : ALL_PAYMENTS;
  }

  setAccessLimit(key: string, value: string | number | null): void {
    const limit = Number(value);
    this.selectedAccessLimits.update((limits) => {
      const next = { ...limits };
      if (Number.isInteger(limit) && limit > 0) {
        next[key] = limit;
      } else {
        delete next[key];
      }
      return next;
    });
  }

  isAccessAccountSelected(accountId: string): boolean {
    return this.selectedAccessBankAccountIds().includes(accountId);
  }

  isAccessBreBKeySelected(key: string): boolean {
    return this.selectedAccessBreBKeys().includes(key);
  }

  areAllAccessFiltersSelectedForAccount(account: BankAccount): boolean {
    const selected = new Set(this.selectedAccessBreBKeys());
    return this.accessFiltersForAccount(account).every((key) => selected.has(key));
  }

  directAccountFilterKey(account: BankAccount): string {
    return `${DIRECT_ACCOUNT_FILTER_PREFIX}${account.id}`;
  }

  accessFiltersForAccount(account: BankAccount): string[] {
    return [this.directAccountFilterKey(account), ...(account.breBKeys ?? [])];
  }

  accountTypeLabel(account: BankAccount): string {
    switch (account.accountType) {
      case 'savings':
        return 'Ahorros';
      case 'checking':
        return 'Corriente';
      case 'wallet':
        return 'Billetera';
      case 'other':
        return 'Otro';
      default:
        return '';
    }
  }

  accountLabel(account: BankAccount): string {
    return `${account.bankId} - ${account.displayName || '****' + account.accountNumberLast4}`;
  }

  scheduleLink(): unknown[] {
    const id = this.businessId();
    return id ? ['/businesses', id, 'schedules'] : ['/businesses'];
  }

  // --- Edición de rol y sedes ----------------------------------------------

  openEdit(member: ApprovedMember): void {
    this.error.set('');
    this.success.set('');
    this.editingMember.set(member);
    this.selectedLocationIds.set([...(member.locationIds ?? [])]);
    this.editForm.reset({ role: member.role });
    this.editOpen.set(true);
  }

  closeEdit(): void {
    if (this.savingEdit()) {
      return;
    }
    this.editOpen.set(false);
    this.editingMember.set(null);
  }

  openAccess(member: ApprovedMember): void {
    if (member.role !== 'account_staff') {
      return;
    }
    this.error.set('');
    this.success.set('');
    this.accessMember.set(member);
    this.accessOpen.set(true);

    if (this.bankAccounts().length === 0) {
      this.loadBankAccounts(() => this.initializeAccessSelection(member));
      return;
    }
    this.initializeAccessSelection(member);
  }

  closeAccess(): void {
    if (this.savingAccess()) {
      return;
    }
    this.accessOpen.set(false);
    this.accessMember.set(null);
    this.selectedAccessBankAccountIds.set([]);
    this.selectedAccessBreBKeys.set([]);
    this.selectedAccessLimits.set({});
  }

  // --- Apartados de la aplicación --------------------------------------------

  openSectionAccess(member: ApprovedMember): void {
    if (member.role !== 'account_staff') {
      return;
    }
    this.error.set('');
    this.success.set('');
    this.sectionAccessMember.set(member);
    this.selectedSectionAccess.set({
      dashboard: member.sectionAccess?.dashboard ?? true,
      businessData: member.sectionAccess?.businessData ?? true,
      reports: member.sectionAccess?.reports ?? true,
      dashboardSummary: member.sectionAccess?.dashboardSummary ?? true,
      dashboardIncomeTable: member.sectionAccess?.dashboardIncomeTable ?? true,
      dashboardCharts: member.sectionAccess?.dashboardCharts ?? true,
      dashboardSystemStatus: member.sectionAccess?.dashboardSystemStatus ?? true,
      dashboardTotalAmount: member.sectionAccess?.dashboardTotalAmount ?? true,
      dashboardEvents: member.sectionAccess?.dashboardEvents ?? true,
      dashboardReceived: member.sectionAccess?.dashboardReceived ?? true,
      dashboardPending: member.sectionAccess?.dashboardPending ?? true,
      dashboardRejected: member.sectionAccess?.dashboardRejected ?? true,
    });
    this.sectionAccessOpen.set(true);
  }

  closeSectionAccess(): void {
    if (this.savingSectionAccess()) {
      return;
    }
    this.sectionAccessOpen.set(false);
    this.sectionAccessMember.set(null);
    this.selectedSectionAccess.set(DEFAULT_SECTION_ACCESS);
  }

  toggleSectionAccess(section: keyof SectionAccess, checked: boolean): void {
    this.selectedSectionAccess.update((current) => ({ ...current, [section]: checked }));
  }

  saveSectionAccess(): void {
    const businessId = this.businessId();
    const member = this.sectionAccessMember();
    if (!businessId || !member) {
      return;
    }

    this.savingSectionAccess.set(true);
    this.error.set('');
    const loadingRef = this.notifications.loading({
      title: 'Guardando apartados',
      message: 'Estamos actualizando los apartados visibles para el empleado.',
    });
    let loadingClosed = false;
    const closeLoading = () => {
      if (loadingClosed) {
        return;
      }
      loadingClosed = true;
      loadingRef.close();
    };

    const requestedAccess = this.selectedSectionAccess();
    this.businessApi
      .updateMemberSectionAccess(businessId, member.id, requestedAccess)
      .pipe(
        finalize(() => {
          this.savingSectionAccess.set(false);
          closeLoading();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ membership }) => {
          const savedAccess = membership.sectionAccess;
          const confirmed =
            savedAccess &&
            (Object.keys(requestedAccess) as (keyof SectionAccess)[]).every(
              (key) => savedAccess[key] === requestedAccess[key],
            );
          if (!confirmed) {
            const message = 'No se guardaron todos los apartados. Vuelve a intentarlo.';
            this.error.set(message);
            closeLoading();
            void this.notifications.error({
              title: 'No se pudo confirmar el acceso',
              message,
            });
            return;
          }

          this.members.update((members) =>
            members.map((current) =>
              current.id === membership.id
                ? {
                    ...current,
                    sectionAccess: membership.sectionAccess,
                    updatedAt: membership.updatedAt,
                  }
                : current,
            ),
          );
          this.success.set('Apartados del empleado actualizados.');
          closeLoading();
          void this.notifications.success({
            title: 'Apartados actualizados',
            message: 'Los apartados visibles para el empleado se guardaron correctamente.',
          });
          this.savingSectionAccess.set(false);
          this.closeSectionAccess();
        },
        error: (error) => {
          const message = httpErrorMessage(error);
          this.error.set(message);
          closeLoading();
          void this.notifications.error({
            title: 'No se pudo guardar',
            message,
          });
        },
      });
  }

  toggleLocation(locationId: string, checked: boolean): void {
    this.selectedLocationIds.update((ids) =>
      checked ? Array.from(new Set([...ids, locationId])) : ids.filter((id) => id !== locationId),
    );
  }

  toggleAccessAccount(accountId: string, checked: boolean): void {
    this.selectedAccessBankAccountIds.update((ids) =>
      checked ? Array.from(new Set([...ids, accountId])) : ids.filter((id) => id !== accountId),
    );
    const account = this.bankAccounts().find((current) => current.id === accountId);
    const keys = account ? this.accessFiltersForAccount(account) : [];
    if (checked) {
      this.selectedAccessBreBKeys.update((selected) =>
        Array.from(new Set([...selected, ...keys])),
      );
      return;
    }
    this.selectedAccessBreBKeys.update((selected) =>
      selected.filter((key) => !keys.includes(key)),
    );
  }

  toggleAccessBreBKey(key: string, checked: boolean): void {
    this.selectedAccessBreBKeys.update((keys) =>
      checked ? Array.from(new Set([...keys, key])) : keys.filter((current) => current !== key),
    );
  }

  toggleAllAccessFiltersForAccount(account: BankAccount): void {
    const accountKeys = this.accessFiltersForAccount(account);
    const selected = new Set(this.selectedAccessBreBKeys());
    const shouldSelectAll = accountKeys.some((key) => !selected.has(key));

    this.selectedAccessBreBKeys.update((current) => {
      const withoutAccountKeys = current.filter((key) => !accountKeys.includes(key));
      return shouldSelectAll ? [...withoutAccountKeys, ...accountKeys] : withoutAccountKeys;
    });
  }

  submitEdit(): void {
    const businessId = this.businessId();
    const member = this.editingMember();
    if (!businessId || !member || this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.savingEdit.set(true);
    this.error.set('');

    this.businessApi
      .updateMember(businessId, member.id, {
        role: this.editForm.getRawValue().role,
        locationIds: this.selectedLocationIds(),
      })
      .pipe(
        finalize(() => this.savingEdit.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.members.update((members) =>
            members.map((current) =>
              current.id === response.membership.id
                ? { ...current, ...response.membership }
                : current,
            ),
          );
          this.success.set('Empleado actualizado.');
          this.closeEdit();
        },
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }

  // --- Baja (revocación) ----------------------------------------------------

  saveAccess(): void {
    const businessId = this.businessId();
    const member = this.accessMember();
    if (!businessId || !member) {
      return;
    }

    const sourceEventRequest = this.accessPayload();
    if (sourceEventRequest === null) {
      return;
    }

    this.savingAccess.set(true);
    this.error.set('');
    const loadingRef = this.notifications.loading({
      title: 'Guardando acceso',
      message: 'Estamos actualizando los permisos del empleado.',
    });
    let loadingClosed = false;
    const closeLoading = () => {
      if (loadingClosed) {
        return;
      }
      loadingClosed = true;
      loadingRef.close();
    };

    this.businessApi
      .updateMemberSourceEventAccess(businessId, member.id, sourceEventRequest)
      .pipe(
        finalize(() => {
          this.savingAccess.set(false);
          closeLoading();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ membership }) => {
          this.members.update((members) =>
            members.map((current) =>
              current.id === membership.id
                ? {
                    ...current,
                    sourceEventAccess: membership.sourceEventAccess,
                    updatedAt: membership.updatedAt,
                  }
                : current,
            ),
          );
          this.success.set('Cuentas y llaves visibles actualizadas.');
          this.accessOpen.set(false);
          this.accessMember.set(null);
          this.selectedAccessBankAccountIds.set([]);
          this.selectedAccessBreBKeys.set([]);
          this.selectedAccessLimits.set({});
          closeLoading();
          void this.notifications.success({
            title: 'Acceso actualizado',
            message: 'Los permisos del empleado se guardaron correctamente.',
          });
        },
        error: (error) => {
          const message = httpErrorMessage(error);
          this.error.set(message);
          closeLoading();
          void this.notifications.error({
            title: 'No se pudo guardar',
            message,
          });
        },
      });
  }

  async remove(member: ApprovedMember): Promise<void> {
    const businessId = this.businessId();
    if (!businessId) {
      return;
    }

    const confirmed = await this.notifications.confirm({
      title: 'Quitar empleado',
      message: `${this.employeeLabel(member)} perderá el acceso a este negocio.`,
      type: 'warning',
      confirmText: 'Quitar',
    });
    if (!confirmed) {
      return;
    }

    this.actingId.set(member.id);
    this.error.set('');
    this.success.set('');

    this.businessApi
      .updateMembershipStatus(businessId, member.id, { status: 'revoked' })
      .pipe(
        finalize(() => this.actingId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.members.update((members) => members.filter((current) => current.id !== member.id));
          this.success.set('Empleado removido.');
        },
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }

  // --- Compartir código / QR ------------------------------------------------

  openInvite(): void {
    this.inviteOpen.set(true);
  }

  closeInvite(): void {
    this.inviteOpen.set(false);
  }

  copyRegistrationLink(): void {
    const link = this.registrationLink();
    if (!link) {
      return;
    }
    void navigator.clipboard?.writeText(link).then(() => {
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 1500);
    });
  }

  private initializeAccessSelection(member: ApprovedMember): void {
    const activeAccounts = this.selectableBankAccounts();
    const access = member.sourceEventAccess;
    this.selectedAccessLimits.set(
      Object.fromEntries((access?.filterLimits ?? []).map(({ filter, limit }) => [filter, limit])),
    );
    if (access?.enabled === false) {
      this.selectedAccessBankAccountIds.set([]);
      this.selectedAccessBreBKeys.set([]);
      return;
    }

    const selectedAccountIds = access?.bankAccountIds.length
      ? activeAccounts
          .filter((account) => access.bankAccountIds.includes(account.id))
          .map((account) => account.id)
      : activeAccounts.map((account) => account.id);

    this.selectedAccessBankAccountIds.set(selectedAccountIds);

    const availableKeys = this.availableAccessKeys(selectedAccountIds);
    const selectedKeys = access?.allowedBreBKeys.length
      ? access.allowedBreBKeys.filter((key) => availableKeys.includes(key))
      : availableKeys;

    this.selectedAccessBreBKeys.set(selectedKeys);
  }

  private availableAccessKeys(accountIds: string[]): string[] {
    const selected = new Set(accountIds);
    return this.selectableBankAccounts()
      .filter((account) => selected.has(account.id))
      .flatMap((account) => this.accessFiltersForAccount(account));
  }

  private accessPayload(): UpdateSourceEventAccessRequest | null {
    const activeAccountIds = this.selectableBankAccounts().map((account) => account.id);
    const selectedAccountIds = this.selectedAccessBankAccountIds().filter((id) =>
      activeAccountIds.includes(id),
    );

    if (selectedAccountIds.length === 0) {
      return {
        enabled: false,
        bankAccountIds: [],
        allowedBreBKeys: [],
        filterLimits: [],
      };
    }

    const availableKeys = this.availableAccessKeys(selectedAccountIds);
    const selectedKeys = this.selectedAccessBreBKeys().filter((key) =>
      availableKeys.includes(key),
    );
    if (availableKeys.length > 0 && selectedKeys.length === 0) {
      this.error.set('Selecciona Cuenta directa o al menos una llave Bre-B.');
      return null;
    }

    const limits = this.selectedAccessLimits();
    const filterLimits = selectedKeys
      .filter((key) => limits[key])
      .map((key) => ({ filter: key, limit: limits[key] }));

    // Con topes, los filtros van explícitos aunque estén todos: el tope va atado a cada uno.
    return {
      enabled: true,
      bankAccountIds:
        selectedAccountIds.length === activeAccountIds.length ? [] : selectedAccountIds,
      allowedBreBKeys:
        filterLimits.length === 0 &&
        (availableKeys.length === 0 || selectedKeys.length === availableKeys.length)
          ? []
          : selectedKeys,
      filterLimits,
    };
  }

  private handleError(error: unknown): void {
    this.members.set([]);
    if (error instanceof HttpErrorResponse && error.status === 403) {
      this.message.set('No tienes permisos para ver los empleados.');
      return;
    }
    if (error instanceof HttpErrorResponse && error.status === 404) {
      this.message.set('El listado de empleados aún no está disponible en el backend.');
      return;
    }
    this.message.set(httpErrorMessage(error));
  }
}
