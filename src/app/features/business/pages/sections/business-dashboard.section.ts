import { CurrencyPipe, DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideChevronDown,
  LucideChevronLeft,
  LucideChevronRight,
  LucideChevronUp,
} from '@lucide/angular';
import { finalize, interval } from 'rxjs';

import {
  canAccessBusinessSection,
  canViewDashboardIncomeTable,
  canViewDashboardSummary,
  canViewDashboardSummaryPart,
  type DashboardSummaryPart,
} from '../../../../core/constants/business-section-access';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { BankAccount } from '../../../../shared/models/bank-account.models';
import type {
  DashboardChartsSummary,
  DashboardDateRange,
  DashboardSummary,
} from '../../../../shared/models/dashboard-summary.models';
import type {
  SourceEvent,
  SourceEventApprover,
  SourceEventFilters,
  SourceEventQuery,
} from '../../../../shared/models/source-event.models';
import {
  type ManualReviewDecision,
  PaymentTransaction,
  type TransactionFilters,
  type TransactionStatus,
} from '../../../../shared/models/transaction.models';
import type { Notifier } from '../../../../shared/models/notifier.models';
import { BusinessAccountsApiService } from '../../services/business-accounts-api.service';
import {
  NOTIFIER_STATUS_THRESHOLDS,
  computeNotifierStatus,
  emailNotifierStatus,
} from '../../../../shared/utils/notifier-status';
import { transactionCategory } from '../../../../shared/utils/transaction-status';
import { httpErrorMessage } from '../../../../shared/utils/http-error-message';
import {
  MONEY_REPORT_SOURCE_TYPES,
  MONEY_REPORT_STATUSES,
  classifyLiveSourceEvent,
  isMoneyReportEvent,
  sourceEventGroupKey,
} from '../../../../shared/utils/source-event-groups';
import { NotifiersApiService } from '../../../notifiers/services/notifiers-api.service';
import { SourceEventsApiService } from '../../../source-events/services/source-events-api.service';
import { SourceEventsStreamService } from '../../../source-events/services/source-events-stream.service';
import { TtsPlaybackService } from '../../../source-events/services/tts-playback.service';
import { TransactionEventsService } from '../../../transactions/services/transaction-events.service';
import { TransactionsApiService } from '../../../transactions/services/transactions-api.service';
import { DashboardChartsPanel } from '../../components/dashboard/dashboard-charts';
import { DashboardEventsPanel } from '../../components/dashboard/dashboard-events';
import {
  DashboardKpiDetailPanel,
  type KpiDetailKind,
} from '../../components/dashboard/dashboard-kpi-detail';
import {
  DashboardStatusPanel,
  type NotifierStatusRow,
} from '../../components/dashboard/dashboard-status';
import { ApplyInvoiceModal } from '../../components/dashboard/apply-invoice-modal';
import { SourceEventDetailModal } from '../../components/dashboard/source-event-detail-modal';
import { TransactionDetailModal } from '../../components/dashboard/transaction-detail-modal';
import { VerifyTransactionModal } from '../../components/dashboard/verify-transaction-modal';
import { DashboardApiService } from '../../services/dashboard-api.service';
import {
  DateRangePicker,
  type DateRangePreset,
  defaultDashboardRange,
} from '../../../../shared/ui/date-range-picker/date-range-picker';
import { Alert, Kpi, PageHeader, StatusChip, type StatusChipTone } from '../../../../shared/ui';
import { HelpTip } from '../../../../shared/ui/help-tip/help-tip';

/** Tamaño de página (cursor) de cada tabla. */
const EVENTS_PAGE_LIMIT = 50;
const TRANSACTIONS_PAGE_LIMIT = 100;
/** Respaldo (ms) de re-consulta de notificadores; el push SSE es la vía principal. */
const NOTIFIERS_BACKUP_POLL_MS = 120_000;
/** Duración (ms) del pulso de "otra fuente confirmó este pago" (algo más que la animación). */
const CORROBORATION_CUE_MS = 2_000;
/** Filtro de pagos sin llave de una cuenta (`direct-account:<id>`), como en el backend. */
const DIRECT_ACCOUNT_FILTER_PREFIX = 'direct-account:';

const EMPTY_CHARTS: DashboardChartsSummary = {
  todayVsLastWeek: { today: 0, lastWeek: 0, todayDate: '', lastWeekDate: '' },
  hourlyHeatmap: [],
  topCustomers: [],
  weeklyTrend: [],
  notificationLatency: [],
};

const EMPTY_SUMMARY: DashboardSummary = {
  range: defaultDashboardRange(),
  kpis: {
    totalAmount: 0,
    paidCount: 0,
    reviewCount: 0,
    receivedCount: 0,
    pendingCount: 0,
    rejectedCount: 0,
    eventsCount: 0,
    attentionCount: 0,
  },
  charts: EMPTY_CHARTS,
  semaphore: {
    level: 'green',
    label: 'Operación normal',
    detail: 'Sin pendientes ni errores.',
  },
  alerts: [],
};

type KpiKey = 'totalAmount' | 'events' | 'received' | 'pending' | 'rejected';

/**
 * Panel de control del negocio (`/businesses/:businessId/dashboard`). Pantalla
 * operativa de un solo viewport: métricas + gráficas configurables, estado del
 * sistema (semáforo + notificadores), eventos en lenguaje claro y tabla de
 * transacciones con filtros, detalle y verificación. El scroll vive dentro de
 * cada zona; nunca scrollea la página completa.
 *
 * Los filtros de las tablas se aplican server-side (con cursor para "cargar
 * más"). Los KPIs y el semáforo usan instantáneas SIN filtrar para que sean un
 * resumen estable del negocio, independiente de lo que el usuario esté filtrando
 * en cada tabla.
 */
/** ¿La lista está ordenada por monto? (los eventos sin monto no aparecen). */
function isAmountSort(filters: SourceEventFilters): boolean {
  return filters.sort === 'amount_asc' || filters.sort === 'amount_desc';
}

@Component({
  selector: 'app-business-dashboard-section',
  imports: [
    HelpTip,
    CurrencyPipe,
    LucideChevronDown,
    LucideChevronLeft,
    LucideChevronRight,
    LucideChevronUp,
    Alert,
    Kpi,
    PageHeader,
    StatusChip,
    DashboardChartsPanel,
    DashboardKpiDetailPanel,
    DashboardStatusPanel,
    DashboardEventsPanel,
    DateRangePicker,
    SourceEventDetailModal,
    TransactionDetailModal,
    VerifyTransactionModal,
    ApplyInvoiceModal,
  ],
  templateUrl: './business-dashboard.section.html',
  styleUrl: './business-dashboard.section.scss',
})
export class BusinessDashboardSection implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('kpiScroller') private readonly kpiScroller?: ElementRef<HTMLElement>;

  private readonly transactionsApi = inject(TransactionsApiService);
  private readonly dashboardApi = inject(DashboardApiService);
  private readonly sourceEventsApi = inject(SourceEventsApiService);
  private readonly sourceEventsStream = inject(SourceEventsStreamService);
  private readonly tts = inject(TtsPlaybackService);
  private readonly notifiersApi = inject(NotifiersApiService);
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly transactionEvents = inject(TransactionEventsService);
  private readonly session = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly thresholds = inject(NOTIFIER_STATUS_THRESHOLDS);
  private readonly document = inject(DOCUMENT);
  private transactionEventsReady = false;
  private businessReady = false;
  private kpiResizeObserver?: ResizeObserver;
  private kpiScrollRaf: number | null = null;

  /** Resumen superior visible u oculto, persistido en localStorage. */
  private static readonly SUMMARY_STORAGE_KEY = 'yep_web.dashboard.summaryVisible';
  readonly summaryVisible = signal<boolean>(this.readSummaryVisible());

  private readonly summaryVisiblePersistEffect = effect(() => {
    const visible = this.summaryVisible();
    this.document.defaultView?.localStorage.setItem(
      BusinessDashboardSection.SUMMARY_STORAGE_KEY,
      visible ? '1' : '0',
    );
  });

  readonly account = computed(() => this.session.activeMembership()?.businessAccount ?? null);
  /** Tope de pagos visibles por filtro del staff (filtro → cuántos ve); vacío = sin topes. */
  private readonly visibleLimits = computed(
    () =>
      new Map(
        (this.session.activeMembership()?.sourceEventAccess?.filterLimits ?? []).map(
          ({ filter, limit }) => [filter, limit] as const,
        ),
      ),
  );
  readonly canViewEventPayload = computed(() => this.session.isSuperUser());
  readonly canViewSummary = computed(() =>
    canViewDashboardSummary(
      this.session.activeMembership()?.role,
      this.session.isSuperUser(),
      this.session.activeMembership()?.sectionAccess,
    ),
  );
  private canViewSummaryPart(part: DashboardSummaryPart): boolean {
    return canViewDashboardSummaryPart(
      part,
      this.session.activeMembership()?.role,
      this.session.isSuperUser(),
      this.session.activeMembership()?.sectionAccess,
    );
  }

  readonly canViewCharts = computed(() => this.canViewSummaryPart('dashboardCharts'));
  readonly canViewSystemStatus = computed(() => this.canViewSummaryPart('dashboardSystemStatus'));
  readonly canViewTotalAmount = computed(() => this.canViewSummaryPart('dashboardTotalAmount'));
  readonly canViewEventsKpi = computed(() => this.canViewSummaryPart('dashboardEvents'));
  readonly canViewReceivedKpi = computed(() => this.canViewSummaryPart('dashboardReceived'));
  readonly canViewPendingKpi = computed(() => this.canViewSummaryPart('dashboardPending'));
  readonly canViewRejectedKpi = computed(() => this.canViewSummaryPart('dashboardRejected'));
  readonly canViewAnyKpi = computed(
    () =>
      this.canViewTotalAmount() ||
      this.canViewEventsKpi() ||
      this.canViewReceivedKpi() ||
      this.canViewPendingKpi() ||
      this.canViewRejectedKpi(),
  );
  readonly canViewInsights = computed(() => this.canViewAnyKpi() || this.canViewCharts());

  readonly canViewIncomeTable = computed(() =>
    canViewDashboardIncomeTable(
      this.session.activeMembership()?.role,
      this.session.isSuperUser(),
      this.session.activeMembership()?.sectionAccess,
    ),
  );
  /** Presentación: chip de conexión en vivo de la barra superior. */
  readonly streamConnected = computed(() => this.sourceEventsStream.connected());
  /** Presentación: tono del chip del semáforo cuando el resumen está oculto. */
  readonly semaphoreTone = computed<StatusChipTone>(() => {
    const level = this.summary().semaphore.level;
    return level === 'red' ? 'error' : level === 'yellow' ? 'warning' : 'success';
  });
  readonly businessName = computed(() => this.account()?.name?.trim() || 'Negocio sin nombre');
  readonly businessId = computed(() => this.session.activeBusinessAccountId());
  /** Enlace "Configurar notificadores" del estado vacío, solo si el usuario puede entrar a esa sección. */
  readonly notifiersLink = computed(() => {
    const id = this.businessId();
    const membership = this.session.activeMembership();
    const allowed = canAccessBusinessSection(
      'notifiers',
      membership?.role,
      this.session.isSuperUser(),
      membership?.sectionAccess,
    );
    return id && allowed ? ['/businesses', id, 'notifiers'] : null;
  });
  readonly invoiceReferenceLabel = computed(
    () => this.account()?.preferences?.invoiceReference?.label || 'Factura número',
  );

  // --- Datos de las tablas (filtrados server-side) ---
  readonly transactions = signal<PaymentTransaction[]>([]);
  readonly sourceEvents = signal<SourceEvent[]>([]);
  readonly notifiers = signal<Notifier[]>([]);

  // --- Instantáneas SIN filtrar para KPIs/semáforo/gráficas ---
  readonly metricsTransactions = signal<PaymentTransaction[]>([]);
  readonly metricsEvents = signal<SourceEvent[]>([]);
  readonly summary = signal<DashboardSummary>(EMPTY_SUMMARY);
  readonly summaryRange = signal<DashboardDateRange>(defaultDashboardRange());
  readonly summaryPreset = signal<DateRangePreset>('today');
  readonly loadingSummary = signal(false);
  readonly summaryError = signal('');

  // --- Filtros + cursor de cada tabla ---
  private readonly eventFilters = signal<SourceEventFilters>({});
  /** Quiénes han aprobado pagos (opciones del filtro "Aprobado por"). */
  readonly eventApprovers = signal<SourceEventApprover[]>([]);
  private readonly txFilters = signal<TransactionFilters>({});
  readonly eventsCursor = signal<string | undefined>(undefined);
  readonly txCursor = signal<string | undefined>(undefined);
  readonly loadingMoreEvents = signal(false);
  readonly loadingMoreTransactions = signal(false);
  readonly eventsHasMore = computed(() => this.eventsCursor() !== undefined);
  readonly txHasMore = computed(() => this.txCursor() !== undefined);

  /**
   * Ventana de eventos "Por revisar" (el backend no supo a qué cuenta entró el
   * pago) que encajan en los demás filtros activos. Se pide aparte de la lista
   * porque esta solo trae su primera página: un "Por revisar" viejo debe
   * seguir contando aunque ya no esté en lo cargado. Alimenta el contador del
   * chip del filtro de estado y se mantiene al día con los eventos en vivo.
   */
  readonly needsReviewEvents = signal<SourceEvent[]>([]);
  readonly needsReviewCount = computed(() => this.needsReviewEvents().length);

  /** IDs de eventos llegados en vivo y aún no vistos (estilo bandeja). */
  readonly unreadEventIds = signal<Set<string>>(new Set());
  /** IDs de reportes que acaban de corroborar en vivo un pago ya listado (pulso breve). */
  readonly corroboratedEventIds = signal<Set<string>>(new Set());
  private readonly corroborationTimers = new Set<ReturnType<typeof setTimeout>>();

  /** Cuentas bancarias del negocio, para resolver nombre/plataforma en eventos. */
  readonly bankAccounts = signal<BankAccount[]>([]);
  readonly bankAccountsById = computed(
    () => new Map(this.bankAccounts().map((account) => [account.id, account])),
  );
  /** Bancos del negocio (fuente estable de opciones para los selects). */
  readonly bankOptions = computed(() => {
    const set = new Set<string>();
    for (const account of this.bankAccounts()) {
      if (account.bankId) set.add(account.bankId);
    }
    return [...set].sort();
  });

  readonly loadingTransactions = signal(false);
  readonly loadingEvents = signal(false);
  readonly loadingNotifiers = signal(false);
  readonly transactionsError = signal('');
  readonly eventsError = signal('');
  readonly notifiersError = signal('');

  readonly loadingAny = computed(
    () =>
      this.loadingTransactions() ||
      this.loadingEvents() ||
      this.loadingNotifiers() ||
      this.loadingSummary(),
  );
  readonly canScrollKpisLeft = signal(false);
  readonly canScrollKpisRight = signal(false);

  /** Tick para recalcular el estado relativo de notificadores sin recargar. */
  private readonly now = signal(Date.now());

  // --- Operación (verificación) ---
  readonly verifyTarget = signal<PaymentTransaction | null>(null);
  readonly invoiceTarget = signal<PaymentTransaction | null>(null);
  /** True cuando el modal de factura además debe confirmar el pago (campo obligatorio). */
  readonly invoiceRequired = signal(false);
  readonly detailTarget = signal<PaymentTransaction | null>(null);
  readonly eventDetailTarget = signal<SourceEvent | null>(null);
  readonly verifyingId = signal<string | null>(null);
  readonly operationError = signal('');
  readonly operationSuccess = signal('');
  readonly activeKpi = signal<KpiKey | null>(null);
  readonly kpiDetailKind = signal<KpiDetailKind>('transactions');
  readonly kpiDetailTitle = signal('');
  readonly kpiDetailTransactions = signal<PaymentTransaction[]>([]);
  readonly kpiDetailEvents = signal<SourceEvent[]>([]);
  readonly loadingKpiDetail = signal(false);

  private readonly transactionRefreshEffect = effect(() => {
    this.transactionEvents.revision();
    if (!this.transactionEventsReady) {
      this.transactionEventsReady = true;
      return;
    }
    this.loadTransactions();
    this.loadSourceEvents();
    this.loadEventApprovers();
    this.loadSummary();
  });

  /**
   * Al cambiar de negocio la ruta reutiliza este componente (mismo route config,
   * otro `:businessId`), así que `ngOnInit` no vuelve a correr. Este effect
   * reacciona al cambio de cuenta activa y recarga todo el dashboard. La primera
   * ejecución la absorbe `ngOnInit` (bandera `businessReady`).
   */
  private readonly businessSwitchEffect = effect(() => {
    const businessId = this.businessId();
    if (!this.businessReady) {
      this.businessReady = true;
      return;
    }
    if (!businessId) {
      return;
    }
    this.refresh();
    this.loadBankAccounts();
  });

  // --- Métricas — sobre la instantánea SIN filtrar ---
  readonly totalAmount = computed(() => this.summary().kpis.totalAmount);
  readonly receivedCount = computed(() => this.summary().kpis.receivedCount);
  readonly pendingCount = computed(() => this.summary().kpis.pendingCount);
  readonly rejectedCount = computed(() => this.summary().kpis.rejectedCount);
  readonly eventsCount = computed(() => this.summary().kpis.eventsCount);
  readonly attentionCount = computed(() => this.summary().kpis.attentionCount);

  // --- Estado de notificadores ---
  // El semáforo global viene del backend (summary().semaphore): ya sabe
  // distinguir un notificador de correo (sin heartbeat) de uno con problemas
  // reales de Gmail. Aquí solo derivamos el punto de cada fila individual:
  // heartbeat para phone_app/desktop_app, salud de Gmail para email_gmail.
  readonly notifierRows = computed<NotifierStatusRow[]>(() => {
    const now = this.now();
    const emailChannelDown = this.summary().alerts.some(
      (alert) => alert.type === 'gmail_credentials',
    );
    return this.notifiers().map((notifier) => ({
      notifier,
      status:
        notifier.type === 'email_gmail'
          ? emailNotifierStatus(emailChannelDown)
          : computeNotifierStatus(notifier, this.thresholds, now),
    }));
  });

  ngOnInit(): void {
    this.refresh();
    this.loadBankAccounts();

    // Reloj: recalcula los estados relativos de los notificadores para que el
    // paso a "fuera de línea" (silencio, sin heartbeat) aparezca sin recargar.
    // El paso a "en línea" llega instantáneo por SSE (notifier-status).
    interval(this.thresholds.refreshIntervalMs)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.now.set(Date.now()));

    // Respaldo con intervalo largo: re-consulta la lista por si se perdió algún
    // push SSE o hubo cambios que no vienen por heartbeat (desemparejar,
    // desactivar desde otra sesión).
    interval(NOTIFIERS_BACKUP_POLL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refreshNotifiers());

    // Eventos en vivo (SSE): aparecen al instante en la lista, sin recargar.
    this.sourceEventsStream.events$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => this.onLiveEvent(event));

    // Transacciones en vivo (SSE): actualizan KPIs/semáforo y las filas visibles.
    this.sourceEventsStream.transactions$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((transaction) => this.onLiveTransaction(transaction));

    // Estado de notificadores en vivo (SSE): al latir el dispositivo pasa a verde.
    this.sourceEventsStream.notifierStatus$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((notifier) => this.onLiveNotifierStatus(notifier));
  }

  /**
   * Transaccion llegada en vivo. Siempre alimenta las metricas. En la tabla se
   * inserta o actualiza si encaja en el filtro activo, como los eventos.
   */
  private onLiveTransaction(transaction: PaymentTransaction): void {
    this.metricsTransactions.update((list) => this.upsertTransaction(list, transaction));
    this.loadSummary();
    this.transactions.update((list) => {
      const index = list.findIndex((current) => current.id === transaction.id);
      const matches = this.matchesTransactionFilter(transaction, this.txFilters());
      if (index < 0 && !matches) {
        return list;
      }
      if (!matches) {
        return list.filter((current) => current.id !== transaction.id);
      }
      if (index < 0) {
        return [transaction, ...list];
      }
      const next = [...list];
      next[index] = transaction;
      return next;
    });
    this.now.set(Date.now());
  }

  /** Inserta o reemplaza una transacción por id, manteniendo el orden. */
  private upsertTransaction(
    list: PaymentTransaction[],
    transaction: PaymentTransaction,
  ): PaymentTransaction[] {
    const index = list.findIndex((current) => current.id === transaction.id);
    if (index >= 0) {
      const next = [...list];
      next[index] = transaction;
      return next;
    }
    return [transaction, ...list];
  }

  /** La transaccion encaja en el filtro activo de la tabla. */
  private matchesTransactionFilter(
    transaction: PaymentTransaction,
    filters: TransactionFilters,
  ): boolean {
    if (filters.bankId && transaction.bankId.toLowerCase() !== filters.bankId.toLowerCase()) {
      return false;
    }
    if (filters.statuses) {
      const statuses = filters.statuses
        .split(',')
        .map((status) => status.trim())
        .filter(Boolean);
      if (statuses.length > 0 && !statuses.includes(transaction.status)) {
        return false;
      }
    }
    if (filters.amountMin !== undefined && transaction.amount < filters.amountMin) {
      return false;
    }
    if (filters.amountMax !== undefined && transaction.amount > filters.amountMax) {
      return false;
    }
    const transactionTime = Date.parse(transaction.transactionDate);
    if (filters.from && transactionTime < Date.parse(filters.from)) {
      return false;
    }
    if (filters.to && transactionTime > Date.parse(filters.to)) {
      return false;
    }
    if (filters.q) {
      const term = filters.q.trim().toLowerCase();
      const reference = (transaction.reference ?? '').toLowerCase();
      if (!reference.startsWith(term)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Estado de notificador llegado en vivo (heartbeat). Actualiza el notificador
   * en el listado para que el semáforo/estado del sistema reflejen "en línea" al
   * instante; el paso a "fuera de línea" (silencio) lo sigue calculando el reloj.
   */
  private onLiveNotifierStatus(notifier: Notifier): void {
    this.notifiers.update((list) => {
      const index = list.findIndex((current) => current.id === notifier.id);
      if (index < 0) {
        return [notifier, ...list];
      }
      const next = [...list];
      next[index] = notifier;
      return next;
    });
    this.now.set(Date.now());
  }

  ngAfterViewInit(): void {
    this.scheduleKpiScrollStateUpdate();

    const element = this.kpiScroller?.nativeElement;
    const ResizeObserverCtor = this.document.defaultView?.ResizeObserver;
    if (!element || !ResizeObserverCtor) {
      return;
    }

    this.kpiResizeObserver = new ResizeObserverCtor(() => this.scheduleKpiScrollStateUpdate());
    this.kpiResizeObserver.observe(element);
  }

  ngOnDestroy(): void {
    this.corroborationTimers.forEach((timer) => clearTimeout(timer));
    this.corroborationTimers.clear();
    this.kpiResizeObserver?.disconnect();
    if (this.kpiScrollRaf !== null) {
      this.document.defaultView?.cancelAnimationFrame(this.kpiScrollRaf);
      this.kpiScrollRaf = null;
    }
  }

  /**
   * Procesa un evento llegado en vivo. Siempre alimenta la instantánea de
   * métricas (para el semáforo). En la tabla solo se ofrece si encaja en el
   * filtro activo: si encaja se acumula en un buffer y se muestra el pill
   * "N nuevos" (sin saltar la vista del usuario); si no encaja, se ignora.
   */
  private onLiveEvent(event: SourceEvent): void {
    if (!isMoneyReportEvent(event)) {
      return;
    }

    // Lectura en voz alta (si el operador activó el toggle). No depende del
    // filtro de columnas de la tabla: se anuncia todo ingreso que encaje en el
    // permiso. Si el empleado no tiene acceso a la tabla de ingresos, tampoco
    // se activa la voz para estos eventos (aunque haya quedado encendida en su
    // localStorage de una sesión anterior).
    if (this.canViewIncomeTable()) {
      this.tts.speak(event);
    }

    this.metricsEvents.update((events) => this.trimToVisibleLimits(this.upsert(events, event)));
    this.loadSummary();
    this.now.set(Date.now());
    this.trackNeedsReview(event);

    if (!this.matchesEventFilter(event, this.eventFilters())) {
      // Ya no encaja en el filtro activo (p. ej. un "Por revisar" que se
      // resolvió con ese filtro puesto): sale de la lista en vez de quedarse
      // mostrando el estado viejo.
      this.dropListedEvent(event.id);
      return;
    }
    // Se clasifica contra la lista ANTES de insertar: ¿es un reporte nuevo o
    // la reemisión de uno ya listado? ¿se suma a la fila de un pago ya listado?
    const change = classifyLiveSourceEvent(this.sourceEvents(), event);
    this.sourceEvents.update((events) => this.trimToVisibleLimits(this.upsert(events, event)));

    // Campana de "no leído" = pago nuevo. Una corroboración (se suma a la fila
    // de un pago ya listado, o el backend la marca con `firstReport: false`)
    // nunca la enciende: si el usuario ya abrió ese pago, sigue visto. Las
    // reemisiones (cambio de estado) tampoco re-marcan como no leído algo que
    // ya se abrió.
    // - Emisión temprana (`linkPending`): aún no se sabe si es corroboración;
    //   se muestra como fila nueva con campana (si resulta ser primer reporte,
    //   ya quedó marcada; si el anuncio final no llega, sigue siendo un pago).
    // - Anuncio final con `firstReport: false`: el backend confirma que es
    //   corroboración, así que se retira la campana que encendió su emisión
    //   temprana; la fila del pago conserva el estado de sus otros reportes.
    // - Al fundirse filas sin esa confirmación no se quita nada: el reporte que
    //   se suma puede ser justo el primero, aún sin ver.
    if (event.firstReport === false) {
      this.setEventsUnread([event.id], false);
    } else if (change.isNewReport && !change.corroborates) {
      this.setEventsUnread([event.id], true);
    }
    if (change.corroborates) {
      this.cueCorroboration(event.id);
    }
    this.now.set(Date.now());
  }

  /** Pulso visual breve en la fila del pago (sin sonido); se retira solo. */
  private cueCorroboration(eventId: string): void {
    this.corroboratedEventIds.update((ids) => new Set(ids).add(eventId));
    const timer = setTimeout(() => {
      this.corroborationTimers.delete(timer);
      this.corroboratedEventIds.update((ids) => {
        const next = new Set(ids);
        next.delete(eventId);
        return next;
      });
    }, CORROBORATION_CUE_MS);
    this.corroborationTimers.add(timer);
  }

  /**
   * El contador de "Por revisar" sigue al evento en vivo: entra si quedó por
   * revisar (dentro de los demás filtros) y sale si una reemisión lo resolvió.
   * No toca el signal si nada cambia.
   */
  private trackNeedsReview(event: SourceEvent): void {
    const matches = this.matchesEventFilter(event, this.needsReviewFilters());
    const listed = this.needsReviewEvents().some((current) => current.id === event.id);
    if (!matches && !listed) {
      return;
    }
    this.needsReviewEvents.update((events) =>
      matches ? this.upsert(events, event) : events.filter((current) => current.id !== event.id),
    );
  }

  /** Saca de la lista un evento que ya no encaja en el filtro activo (y apaga su campana). */
  private dropListedEvent(eventId: string): void {
    if (!this.sourceEvents().some((current) => current.id === eventId)) {
      return;
    }
    this.sourceEvents.update((events) => events.filter((current) => current.id !== eventId));
    this.setEventsUnread([eventId], false);
  }

  /** Marca/desmarca ids como no leídos (no toca el signal si nada cambia). */
  private setEventsUnread(eventIds: string[], unread: boolean): void {
    const current = this.unreadEventIds();
    if (eventIds.every((id) => current.has(id) === unread)) {
      return;
    }
    const next = new Set(current);
    for (const id of eventIds) {
      if (unread) next.add(id);
      else next.delete(id);
    }
    this.unreadEventIds.set(next);
  }

  /** ¿El evento encaja en el filtro activo de la tabla de eventos? */
  private matchesEventFilter(event: SourceEvent, filters: SourceEventFilters): boolean {
    if (!isMoneyReportEvent(event)) {
      return false;
    }
    if (filters.sourceType && event.sourceType !== filters.sourceType) {
      return false;
    }
    if (filters.status && event.status !== filters.status) {
      return false;
    }
    if (
      filters.bankId &&
      (event.normalized?.bankId ?? '').toLowerCase() !== filters.bankId.toLowerCase()
    ) {
      return false;
    }
    const amount = event.normalized?.amount;
    if (
      filters.minAmount !== undefined ||
      filters.maxAmount !== undefined ||
      isAmountSort(filters)
    ) {
      if (typeof amount !== 'number') return false;
      if (filters.minAmount !== undefined && amount < filters.minAmount) return false;
      if (filters.maxAmount !== undefined && amount > filters.maxAmount) return false;
    }
    const createdAt = new Date(event.createdAt).getTime();
    if (filters.from && createdAt < new Date(filters.from).getTime()) return false;
    if (filters.to && createdAt > new Date(filters.to).getTime()) return false;
    if (filters.approval || filters.approvedBy) {
      const approved =
        event.approval?.decision === 'confirmed' &&
        (!filters.approvedBy || event.approval.byUserId === filters.approvedBy);
      const wantApproved = (filters.approval ?? 'approved') === 'approved';
      if (wantApproved && !approved) return false;
      if (!wantApproved && event.approval?.decision === 'confirmed') return false;
    }
    if (filters.q) {
      const term = filters.q.trim();
      const digits = term.replace(/\D/g, '');
      const isNumericSearch = digits.length > 0 && !/\p{L}/u.test(term);
      if (isNumericSearch) {
        return event.normalized?.amount === Number(digits);
      }
      const body = this.eventSearchBody(event).toLowerCase();
      return body.includes(term.toLowerCase());
    }
    return true;
  }

  private eventSearchBody(event: SourceEvent): string {
    const notification = event.rawPayload?.['notification'] as
      | { text?: unknown; bigText?: unknown }
      | undefined;
    return [
      notification?.text,
      notification?.bigText,
      event.rawPayload?.['snippet'],
      event.rawPayload?.['bodyText'],
    ]
      .filter((value): value is string => typeof value === 'string')
      .join(' ');
  }

  /** Mismos filtros activos de la tabla, pero solo el estado "Por revisar" (contador del chip). */
  private needsReviewFilters(): SourceEventFilters {
    return { ...this.eventFilters(), status: 'needs_review' };
  }

  private moneyReportQuery(
    cursor?: string,
    filters: SourceEventFilters = this.eventFilters(),
  ): SourceEventQuery {
    const query: SourceEventQuery = {
      ...filters,
      limit: EVENTS_PAGE_LIMIT,
      cursor,
    };

    if (!filters.sourceType) {
      query.sourceTypes = MONEY_REPORT_SOURCE_TYPES;
    }

    if (!filters.status) {
      query.statuses = MONEY_REPORT_STATUSES;
    }

    return query;
  }

  /** Inserta o reemplaza un evento por id, manteniendo el orden por recientes. */
  private upsert(events: SourceEvent[], event: SourceEvent): SourceEvent[] {
    const index = events.findIndex((current) => current.id === event.id);
    if (index >= 0) {
      const next = [...events];
      // El push en vivo no trae la aprobación (solo la trae el listado): se
      // conserva la que ya se conocía para que la fila no la pierda.
      next[index] = { ...event, approval: event.approval ?? events[index].approval };
      return next;
    }
    const sort = this.eventFilters().sort;
    if (sort === 'amount_asc' || sort === 'amount_desc') {
      // Con la lista ordenada por monto, el pago nuevo entra en su lugar.
      const amount = event.normalized?.amount ?? 0;
      const at = events.findIndex((current) => {
        const other = current.normalized?.amount ?? 0;
        return sort === 'amount_asc' ? other > amount : other < amount;
      });
      const next = [...events];
      next.splice(at < 0 ? next.length : at, 0, event);
      return next;
    }
    return [event, ...events];
  }

  /**
   * Staff con tope de pagos por filtro ("Cuentas y llaves visibles"): el pago
   * que llega en vivo saca de la lista al más viejo de su filtro, como hace el
   * servidor al recargar. Sin topes devuelve la misma lista.
   */
  private trimToVisibleLimits(events: SourceEvent[]): SourceEvent[] {
    const limits = this.visibleLimits();
    if (limits.size === 0) {
      return events;
    }
    const byFilter = new Map<string, SourceEvent[]>();
    for (const event of events) {
      const filter =
        event.normalized?.receiverBreBKey ||
        (event.reportedBankAccountId
          ? `${DIRECT_ACCOUNT_FILTER_PREFIX}${event.reportedBankAccountId}`
          : '');
      if (limits.has(filter)) {
        byFilter.set(filter, [...(byFilter.get(filter) ?? []), event]);
      }
    }
    const hidden = new Set<string>();
    for (const [filter, filtered] of byFilter) {
      [...filtered]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(limits.get(filter))
        .forEach((event) => hidden.add(event.id));
    }
    return hidden.size === 0 ? events : events.filter((event) => !hidden.has(event.id));
  }

  toggleSummary(): void {
    this.summaryVisible.update((visible) => !visible);
    this.scheduleKpiScrollStateUpdate();
  }

  scrollKpis(direction: 'left' | 'right'): void {
    const element = this.kpiScroller?.nativeElement;
    if (!element) {
      return;
    }

    const distance = Math.max(180, Math.floor(element.clientWidth * 0.72));
    element.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
    this.scheduleKpiScrollStateUpdate();
  }

  updateKpiScrollState(): void {
    this.scheduleKpiScrollStateUpdate();
  }

  private scheduleKpiScrollStateUpdate(): void {
    const win = this.document.defaultView;
    if (!win || this.kpiScrollRaf !== null) {
      return;
    }

    this.kpiScrollRaf = win.requestAnimationFrame(() => {
      this.kpiScrollRaf = null;
      this.setKpiScrollState();
    });
  }

  private setKpiScrollState(): void {
    const element = this.kpiScroller?.nativeElement;
    if (!element) {
      this.canScrollKpisLeft.set(false);
      this.canScrollKpisRight.set(false);
      return;
    }

    const maxScrollLeft = element.scrollWidth - element.clientWidth;
    const tolerance = 2;
    this.canScrollKpisLeft.set(element.scrollLeft > tolerance);
    this.canScrollKpisRight.set(maxScrollLeft - element.scrollLeft > tolerance);
  }

  private readSummaryVisible(): boolean {
    const raw = this.document.defaultView?.localStorage.getItem(
      BusinessDashboardSection.SUMMARY_STORAGE_KEY,
    );
    return raw !== '0';
  }

  /**
   * Marca como visto el pago del evento (al abrirlo en la lista, estilo
   * bandeja): TODOS los reportes de su fila, no solo el representante. Si no,
   * un hermano no leído dejaría la campana de la fila encendida para siempre.
   */
  markEventSeen(event: SourceEvent): void {
    const key = sourceEventGroupKey(event);
    const groupIds = this.sourceEvents()
      .filter((current) => sourceEventGroupKey(current) === key)
      .map((current) => current.id);
    this.setEventsUnread([event.id, ...groupIds], false);
  }

  loadBankAccounts(): void {
    const businessId = this.businessId();
    if (!businessId) {
      return;
    }
    this.businessApi
      .listBankAccounts(businessId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.bankAccounts.set(response.bankAccounts),
        error: () => this.bankAccounts.set([]),
      });
  }

  refresh(): void {
    if (!this.session.activeBusinessAccountId()) {
      return;
    }
    this.loadTransactions();
    this.loadSourceEvents();
    this.loadEventApprovers();
    this.loadSummary();
    this.loadNotifiers();
  }

  // --- Filtros (server-side) --------------------------------------------------

  onEventFiltersChange(filters: SourceEventFilters): void {
    this.eventFilters.set(filters);
    this.loadSourceEvents();
  }

  onTransactionFiltersChange(filters: TransactionFilters): void {
    this.txFilters.set(filters);
    this.loadTransactions();
  }

  onSummaryRangeChange(value: { range: DashboardDateRange; preset: DateRangePreset }): void {
    this.summaryRange.set(value.range);
    this.summaryPreset.set(value.preset);
    this.loadSummary();
    const active = this.activeKpi();
    if (active) {
      this.openKpiDetail(active);
    }
  }

  openKpiDetail(key: KpiKey): void {
    const visible: Record<KpiKey, boolean> = {
      totalAmount: this.canViewTotalAmount(),
      events: this.canViewEventsKpi(),
      received: this.canViewReceivedKpi(),
      pending: this.canViewPendingKpi(),
      rejected: this.canViewRejectedKpi(),
    };
    if (!this.canViewSummary() || !visible[key]) return;
    this.activeKpi.set(key);
    this.kpiDetailTitle.set(this.kpiTitle(key));
    this.loadingKpiDetail.set(true);
    this.kpiDetailTransactions.set([]);
    this.kpiDetailEvents.set([]);

    if (key === 'events') {
      this.kpiDetailKind.set('events');
      this.sourceEventsApi
        .list({
          sourceTypes: MONEY_REPORT_SOURCE_TYPES,
          statuses: MONEY_REPORT_STATUSES,
          from: this.summaryRange().from,
          to: this.summaryRange().to,
          limit: EVENTS_PAGE_LIMIT,
        })
        .pipe(
          finalize(() => this.loadingKpiDetail.set(false)),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe({
          next: (response) => this.kpiDetailEvents.set(response.sourceEvents),
          error: (error) => this.operationError.set(httpErrorMessage(error)),
        });
      return;
    }

    this.kpiDetailKind.set('transactions');
    this.transactionsApi
      .list({
        from: this.summaryRange().from,
        to: this.summaryRange().to,
        statuses: this.kpiStatuses(key)?.join(','),
        limit: TRANSACTIONS_PAGE_LIMIT,
      })
      .pipe(
        finalize(() => this.loadingKpiDetail.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => this.kpiDetailTransactions.set(response.transactions),
        error: (error) => this.operationError.set(httpErrorMessage(error)),
      });
  }

  closeKpiDetail(): void {
    this.activeKpi.set(null);
    this.kpiDetailTransactions.set([]);
    this.kpiDetailEvents.set([]);
  }

  private kpiTitle(key: KpiKey): string {
    const titles: Record<KpiKey, string> = {
      totalAmount: 'Detalle de total capturado',
      events: 'Detalle de eventos detectados',
      received: 'Detalle de transacciones recibidas',
      pending: 'Detalle de pendientes',
      rejected: 'Detalle de rechazadas',
    };
    return titles[key];
  }

  private kpiStatuses(key: KpiKey): TransactionStatus[] | undefined {
    switch (key) {
      case 'pending':
        return ['CREATED', 'PENDING_VERIFICATION', 'NEEDS_INPUT'];
      case 'rejected':
        return ['REJECTED', 'DUPLICATE', 'CANCELLED'];
      default:
        return undefined;
    }
  }

  // --- Carga de datos ---------------------------------------------------------

  loadTransactions(): void {
    this.loadingTransactions.set(true);
    this.transactionsError.set('');

    this.transactionsApi
      .list({ ...this.txFilters(), limit: TRANSACTIONS_PAGE_LIMIT })
      .pipe(
        finalize(() => this.loadingTransactions.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.transactions.set(response.transactions);
          this.txCursor.set(response.nextCursor);
          this.now.set(Date.now());
        },
        error: (error) => this.transactionsError.set(httpErrorMessage(error)),
      });
  }

  loadMoreTransactions(): void {
    const cursor = this.txCursor();
    if (!cursor || this.loadingMoreTransactions()) {
      return;
    }
    this.loadingMoreTransactions.set(true);

    this.transactionsApi
      .list({ ...this.txFilters(), limit: TRANSACTIONS_PAGE_LIMIT, cursor })
      .pipe(
        finalize(() => this.loadingMoreTransactions.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.transactions.update((current) => [...current, ...response.transactions]);
          this.txCursor.set(response.nextCursor);
        },
        error: (error) => this.transactionsError.set(httpErrorMessage(error)),
      });
  }

  loadSourceEvents(): void {
    this.loadingEvents.set(true);
    this.eventsError.set('');
    // Al recargar (filtro o refresh) descartamos lo acumulado en vivo: la nueva
    // página ya trae el estado más reciente que encaja en el filtro.
    // Con el filtro "Por revisar" puesto, la propia lista es la ventana del
    // contador; si no, se pide aparte.
    const reviewOnly = this.eventFilters().status === 'needs_review';
    this.sourceEventsApi
      .list(this.moneyReportQuery())
      .pipe(
        finalize(() => this.loadingEvents.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.sourceEvents.set(response.sourceEvents);
          this.eventsCursor.set(response.nextCursor);
          if (reviewOnly) {
            this.needsReviewEvents.set(response.sourceEvents);
          }
        },
        error: (error) => this.eventsError.set(httpErrorMessage(error)),
      });
    if (!reviewOnly) {
      this.loadNeedsReviewEvents();
    }
  }

  /** Opciones del filtro "Aprobado por". Falla en silencio (el filtro queda sin nombres). */
  private loadEventApprovers(): void {
    this.sourceEventsApi
      .approvers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.eventApprovers.set(response.approvers),
        error: () => undefined,
      });
  }

  /**
   * Recarga la ventana de "Por revisar" para el contador del chip. Falla en
   * silencio: el contador no bloquea la lista (el chip queda sin número).
   */
  private loadNeedsReviewEvents(): void {
    this.sourceEventsApi
      .list(this.moneyReportQuery(undefined, this.needsReviewFilters()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.needsReviewEvents.set(response.sourceEvents),
        error: () => undefined,
      });
  }

  loadMoreEvents(): void {
    const cursor = this.eventsCursor();
    if (!cursor || this.loadingMoreEvents()) {
      return;
    }
    this.loadingMoreEvents.set(true);

    this.sourceEventsApi
      .list(this.moneyReportQuery(cursor))
      .pipe(
        finalize(() => this.loadingMoreEvents.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.sourceEvents.update((current) => [...current, ...response.sourceEvents]);
          this.eventsCursor.set(response.nextCursor);
        },
        error: (error) => this.eventsError.set(httpErrorMessage(error)),
      });
  }

  /** Instantáneas SIN filtrar para KPIs/semáforo (últimas N). */
  private loadMetrics(): void {
    this.transactionsApi
      .list({ limit: TRANSACTIONS_PAGE_LIMIT })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.metricsTransactions.set(response.transactions),
        error: () => {
          /* Los KPIs degradan a 0 silenciosamente; la tabla ya muestra error. */
        },
      });

    this.sourceEventsApi
      .list(this.moneyReportQuery())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.metricsEvents.set(response.sourceEvents),
        error: () => {
          /* idem */
        },
      });
  }

  private loadSummary(): void {
    this.loadingSummary.set(true);
    this.summaryError.set('');
    this.dashboardApi
      .summary(this.summaryRange())
      .pipe(
        finalize(() => this.loadingSummary.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (summary) => this.summary.set(summary),
        error: (error) => this.summaryError.set(httpErrorMessage(error)),
      });
  }

  loadNotifiers(): void {
    this.loadingNotifiers.set(true);
    this.notifiersError.set('');

    this.notifiersApi
      .list()
      .pipe(
        finalize(() => this.loadingNotifiers.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.notifiers.set(response.notifiers);
          this.now.set(Date.now());
        },
        error: (error) => this.notifiersError.set(httpErrorMessage(error)),
      });
  }

  /**
   * Recarga silenciosa de notificadores (sin spinner global) para el
   * auto-refresco periódico: refleja transiciones online/offline sin parpadeo.
   */
  private refreshNotifiers(): void {
    if (!this.session.activeBusinessAccountId()) {
      return;
    }
    this.notifiersApi
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifiers.set(response.notifiers);
          this.now.set(Date.now());
        },
        error: () => undefined,
      });
  }

  // --- Detalle / verificación -------------------------------------------------

  openKpiTransactionDetail(transaction: PaymentTransaction): void {
    this.closeKpiDetail();
    this.openDetail(transaction);
  }

  openKpiEventDetail(event: SourceEvent): void {
    this.closeKpiDetail();
    this.openEventDetail(event);
  }

  openDetail(transaction: PaymentTransaction): void {
    this.detailTarget.set(transaction);
  }

  closeDetail(): void {
    this.detailTarget.set(null);
  }

  /**
   * Siempre abre el modal de evento (un solo modal para toda la fila
   * unificada): si ya tiene transacción enlazada, el propio modal muestra el
   * comprobante, el nivel de verificación y las acciones de verificar/aplicar
   * a factura (vía `TransactionSupportsPanel`).
   */
  openEventDetail(event: SourceEvent): void {
    this.markEventSeen(event);
    this.eventDetailTarget.set(event);
  }

  /**
   * Abre el detalle de un evento a partir de su id (lo pide el modal de
   * transacción al hacer click en un soporte de tipo evento bancario). Trae el
   * evento y reutiliza el mismo modal de detalle de evento.
   */
  openEventById(eventId: string): void {
    this.sourceEventsApi
      .get(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.openEventDetail(response.sourceEvent),
        error: (error) => this.operationError.set(httpErrorMessage(error)),
      });
  }

  closeEventDetail(): void {
    this.eventDetailTarget.set(null);
  }

  /**
   * Tras completar datos faltantes desde el modal: refresca el detalle con la
   * transacción actualizada y recarga la lista/métricas.
   */
  onTransactionUpdated(transaction: PaymentTransaction): void {
    this.detailTarget.set(transaction);
    this.transactions.update((transactions) =>
      transactions.map((current) => (current.id === transaction.id ? transaction : current)),
    );
    this.transactionEvents.notifyChanged();
  }

  askVerify(transaction: PaymentTransaction): void {
    this.operationError.set('');
    this.operationSuccess.set('');
    this.verifyTarget.set(transaction);
  }

  cancelVerify(): void {
    this.verifyTarget.set(null);
  }

  confirmVerify(transaction: PaymentTransaction): void {
    const invoiceConfig = this.account()?.preferences?.invoiceReference;
    if (invoiceConfig?.required && !transaction.invoiceReference) {
      // El campo es obligatorio para confirmar: en vez de mandar una
      // confirmación que el backend rechazaría con 400, se cierra Verificar
      // y se abre directo el modal de factura, que es quien confirma.
      this.verifyTarget.set(null);
      this.invoiceRequired.set(true);
      this.invoiceTarget.set(transaction);
      return;
    }
    this.submitManualDecision(transaction, 'confirmed');
  }

  rejectVerify(transaction: PaymentTransaction): void {
    this.submitManualDecision(transaction, 'rejected');
  }

  askApplyInvoice(transaction: PaymentTransaction): void {
    this.operationError.set('');
    this.operationSuccess.set('');
    this.invoiceRequired.set(false);
    this.invoiceTarget.set(transaction);
  }

  cancelInvoice(): void {
    this.invoiceTarget.set(null);
  }

  onInvoiceSaved(transaction: PaymentTransaction): void {
    this.transactions.update((transactions) =>
      transactions.map((current) => (current.id === transaction.id ? transaction : current)),
    );
    this.operationSuccess.set(
      this.invoiceRequired() ? 'Pago confirmado y factura asociada.' : 'Factura asociada.',
    );
    this.invoiceTarget.set(null);
    this.transactionEvents.notifyChanged();
  }

  private submitManualDecision(
    transaction: PaymentTransaction,
    decision: ManualReviewDecision,
  ): void {
    this.verifyingId.set(transaction.id);
    this.operationError.set('');
    this.operationSuccess.set('');

    this.transactionsApi
      .manualDecision(transaction.id, { decision })
      .pipe(
        finalize(() => this.verifyingId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.transactions.update((transactions) =>
            transactions.map((current) =>
              current.id === response.transaction.id ? response.transaction : current,
            ),
          );
          this.verifyTarget.set(null);
          this.operationSuccess.set(
            decision === 'confirmed' ? 'Pago confirmado.' : 'Transacción rechazada.',
          );
          if (decision === 'confirmed') {
            // Encadena la captura opcional de la factura justo tras confirmar,
            // mientras el usuario sigue con el pago en mente.
            this.invoiceRequired.set(false);
            this.invoiceTarget.set(response.transaction);
          }
          // Recalcula KPIs/semáforo (métricas sin filtrar) y refresca las tablas:
          // "transacciones por atender" cambia al instante, sin recargar.
          this.transactionEvents.notifyChanged();
        },
        error: (error) => this.operationError.set(httpErrorMessage(error)),
      });
  }
}
