import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { BankAccount } from '../../../../shared/models/bank-account.models';
import type {
  NotificationRoutingRule,
  UpdateNotificationRoutingRequest,
} from '../../../../shared/models/notification-routing.models';
import type { ApprovedMember } from '../../../../shared/models/schedule.models';
import { NotificationModalService } from '../../../../shared/ui/notification-modal/notification-modal.service';
import { BanksApiService } from '../../../banks/services/banks-api.service';
import { NotificationRoutingApiService } from '../../../notifications-routing/services/notification-routing-api.service';
import { BusinessAccountsApiService } from '../../services/business-accounts-api.service';
import { BusinessNotificationRoutingSection } from './business-notification-routing.section';

/**
 * Llaves Bre-B por persona en Alertas WhatsApp. `breBKeys: []` en el backend
 * significa "todas", así que desmarcar todas las llaves debe guardar
 * `directOnly: true` (solo pagos directos) y mostrarse así al reabrir.
 */
describe('BusinessNotificationRoutingSection — llaves Bre-B', () => {
  const businessId = '66f0a1b2c3d4e5f607181920';
  const phone = '573001112233';

  const member = {
    id: 'm1',
    userId: 'u1',
    firstName: 'Andrea',
    lastName: 'Ríos',
    cellphoneNumber: phone,
    role: 'account_staff',
  } as unknown as ApprovedMember;

  function account(id: string, keys: string[]): BankAccount {
    return {
      id,
      bankId: 'bancolombia',
      accountNumberLast4: id.slice(-4),
      isActive: true,
      breBKeys: keys,
      breBKeysDisplay: keys.map((k) => `@${k}`),
    } as unknown as BankAccount;
  }

  let rules: NotificationRoutingRule[];
  let accounts: BankAccount[];
  let updates: UpdateNotificationRoutingRequest[];

  /** API falsa con estado: `update` aplica el cambio como lo haría el backend. */
  const routingApi = {
    list: vi.fn(() => of({ rules: structuredClone(rules) })),
    update: vi.fn((id: string, body: UpdateNotificationRoutingRequest) => {
      updates.push(body);
      rules = rules.map((r) => {
        if (r.id !== id) return r;
        const directOnly =
          body.directOnly ?? ((body.breBKeys?.length ?? 0) > 0 ? false : r.directOnly);
        return {
          ...r,
          breBKeys: directOnly ? [] : (body.breBKeys ?? r.breBKeys),
          directOnly,
        };
      });
      return of({ rule: rules.find((r) => r.id === id)! });
    }),
    toggle: vi.fn(),
    create: vi.fn(),
  };

  function baseRule(overrides: Partial<NotificationRoutingRule> = {}): NotificationRoutingRule {
    return {
      id: 'r1',
      accountId: businessId,
      bankId: 'bancolombia',
      bankAccountIds: [],
      breBKeys: [],
      recipientPhone: phone,
      priority: 0,
      active: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      ...overrides,
    };
  }

  function create(): BusinessNotificationRoutingSection {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthSessionService,
          useValue: {
            activeBusinessAccountId: signal(businessId),
            activeMembership: signal({ role: 'account_owner' }),
          },
        },
        {
          provide: BusinessAccountsApiService,
          useValue: {
            listApprovedMembers: vi.fn(() => of({ memberships: [member] })),
            listBankAccounts: vi.fn(() => of({ bankAccounts: accounts })),
          },
        },
        { provide: NotificationRoutingApiService, useValue: routingApi },
        { provide: BanksApiService, useValue: { list: vi.fn(() => of({ banks: [] })) } },
        {
          provide: NotificationModalService,
          useValue: { error: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    });
    const section = TestBed.runInInjectionContext(() => new BusinessNotificationRoutingSection());
    section.load();
    return section;
  }

  beforeEach(() => {
    updates = [];
    vi.clearAllMocks();
  });

  it('desmarcar todas las llaves guarda solo pagos directos y así se ve al reabrir', () => {
    const caja = account('acc-1111', ['caja1', 'caja2']);
    accounts = [caja];
    rules = [baseRule()];
    const section = create();
    expect(section.breBKeysSummary(member, caja)).toBe('Todas las llaves');

    section.toggleBreBKey(member, 'bancolombia', 'caja1');
    expect(updates.at(-1)).toEqual({ breBKeys: ['caja2'], directOnly: false });

    section.toggleBreBKey(member, 'bancolombia', 'caja2');
    expect(updates.at(-1)).toEqual({ breBKeys: [], directOnly: true });

    // Reabrir: una sección nueva carga lo guardado.
    const reopened = create();
    expect(reopened.isBreBKeyEnabled(member, 'bancolombia', 'caja1')).toBe(false);
    expect(reopened.isBreBKeyEnabled(member, 'bancolombia', 'caja2')).toBe(false);
    expect(reopened.breBKeysSummary(member, caja)).toBe('Solo pagos directos (sin llave)');
    expect(reopened.canSelectAllBreBKeys(member, caja)).toBe(true);
  });

  it('con una sola llave, desmarcarla ya no la deja marcada', () => {
    const caja = account('acc-1111', ['caja1']);
    accounts = [caja];
    rules = [baseRule()];
    const section = create();

    section.toggleBreBKey(member, 'bancolombia', 'caja1');

    expect(updates).toEqual([{ breBKeys: [], directOnly: true }]);
    expect(section.isBreBKeyEnabled(member, 'bancolombia', 'caja1')).toBe(false);
    expect(section.breBKeysSummary(member, caja)).toBe('Solo pagos directos (sin llave)');
  });

  it('marcar una llave desde solo directos vuelve a llaves elegidas', () => {
    const caja = account('acc-1111', ['caja1', 'caja2']);
    accounts = [caja];
    rules = [baseRule({ directOnly: true })];
    const section = create();

    section.toggleBreBKey(member, 'bancolombia', 'caja2');

    expect(updates.at(-1)).toEqual({ breBKeys: ['caja2'], directOnly: false });
    expect(section.isBreBKeyEnabled(member, 'bancolombia', 'caja2')).toBe(true);
    expect(section.breBKeysSummary(member, caja)).toBe('1 de 2 llaves');
  });

  it('"Todas las llaves" vuelve a todas (breBKeys vacío, sin solo directos)', () => {
    const caja = account('acc-1111', ['caja1', 'caja2']);
    accounts = [caja];
    rules = [baseRule({ directOnly: true })];
    const section = create();

    section.selectAllBreBKeys(member, caja);

    expect(updates.at(-1)).toEqual({ breBKeys: [], directOnly: false });
    expect(section.breBKeysSummary(member, caja)).toBe('Todas las llaves');
    expect(section.canSelectAllBreBKeys(member, caja)).toBe(false);
  });

  it('"Todas las llaves" en una cuenta no marca las llaves de otra cuenta del banco', () => {
    const caja = account('acc-1111', ['caja1']);
    const domi = account('acc-2222', ['domi1']);
    accounts = [caja, domi];
    rules = [baseRule({ directOnly: true })];
    const section = create();

    section.selectAllBreBKeys(member, caja);

    expect(updates.at(-1)).toEqual({ breBKeys: ['caja1'], directOnly: false });
    expect(section.breBKeysSummary(member, caja)).toBe('Todas las llaves');
    expect(section.breBKeysSummary(member, domi)).toBe('Solo pagos directos (sin llave)');
  });

  it('una regla vieja con breBKeys vacío y sin directOnly sigue mostrando todas', () => {
    const caja = account('acc-1111', ['caja1', 'caja2']);
    accounts = [caja];
    rules = [baseRule()];
    const section = create();

    expect(section.isBreBKeyEnabled(member, 'bancolombia', 'caja1')).toBe(true);
    expect(section.isBreBKeyEnabled(member, 'bancolombia', 'caja2')).toBe(true);
    expect(section.breBKeysSummary(member, caja)).toBe('Todas las llaves');
  });

  it('cuenta sin llaves no muestra resumen', () => {
    const caja = account('acc-1111', []);
    accounts = [caja];
    rules = [baseRule()];
    const section = create();
    expect(section.breBKeysSummary(member, caja)).toBe('');
    expect(section.canSelectAllBreBKeys(member, caja)).toBe(false);
  });
});
