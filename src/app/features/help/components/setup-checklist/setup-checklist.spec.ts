import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { authInterceptor } from '../../../../core/interceptors/auth.interceptor';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { BusinessMembershipRole } from '../../../../shared/models/auth.models';
import { SetupChecklist } from './setup-checklist';

const BUSINESS_ID = 'checklist-business';
const OTHER_BUSINESS_ID = 'other-checklist-business';
const STORAGE_KEY = `yep:setup-checklist:dismissed:${BUSINESS_ID}`;
const OTHER_STORAGE_KEY = `yep:setup-checklist:dismissed:${OTHER_BUSINESS_ID}`;

describe('SetupChecklist', () => {
  let fixture: ComponentFixture<SetupChecklist>;
  let http: HttpTestingController;
  let view: HTMLElement;
  const activeId = signal(BUSINESS_ID);
  const membership = signal<{ businessAccountId: string; role: BusinessMembershipRole } | null>(
    null,
  );

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(OTHER_STORAGE_KEY);
    activeId.set(BUSINESS_ID);
    membership.set({ businessAccountId: BUSINESS_ID, role: 'account_owner' });
    TestBed.configureTestingModule({
      imports: [SetupChecklist],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthSessionService,
          useValue: {
            activeBusinessAccountId: activeId,
            activeMembership: membership,
            accessToken: signal('test-token'),
            isSuperUser: signal(true),
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(OTHER_STORAGE_KEY);
  });

  function mount(id = BUSINESS_ID): void {
    fixture = TestBed.createComponent(SetupChecklist);
    view = fixture.nativeElement;
    fixture.componentRef.setInput('businessId', id);
    render();
  }

  function render(): void {
    fixture.detectChanges();
    TestBed.tick();
  }

  async function renderResult(): Promise<void> {
    await fixture.whenStable();
    render();
  }

  function get(path: string) {
    const request = http.expectOne((candidate) => candidate.url.endsWith(path));
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('x-business-account-id')).toBe(activeId());
    return request;
  }

  function data(
    options: {
      notifiers?: object[];
      locations?: object[];
      bankAccounts?: object[];
      members?: object[];
      requests?: object[];
      rules?: object[];
      events?: object[];
    } = {},
  ): void {
    const business = `/business-accounts/${activeId()}`;
    get('/notifiers').flush({ notifiers: options.notifiers ?? [] });
    get(`${business}/locations`).flush({ locations: options.locations ?? [] });
    get(`${business}/bank-accounts`).flush({ bankAccounts: options.bankAccounts ?? [] });
    get(`${business}/members`).flush({ memberships: options.members ?? [] });
    get(`${business}/membership-requests`).flush({ memberships: options.requests ?? [] });
    get('/notifications-routing').flush({ rules: options.rules ?? [] });

    const events = get('/source-events');
    expect(events.request.params.get('limit')).toBe('1');
    expect(events.request.params.get('sourceTypes')).toBe(
      'NOTIFIER_APP,EMAIL_GMAIL,BANK_SMS,BANK_WEBHOOK',
    );
    expect(events.request.params.get('from')).toBeNull();
    events.flush({ sourceEvents: options.events ?? [] });
  }

  function completedData() {
    return {
      notifiers: [{ active: true, type: 'phone_app', lastSeenAt: new Date().toISOString() }],
      locations: [{ id: 'shop', isActive: true }],
      bankAccounts: [{ isActive: true, locationIds: ['shop'] }],
      members: [{ role: 'account_owner' }, { role: 'account_staff' }],
      rules: [{ active: true, recipientPhone: '+573000000000' }],
      events: [{ sourceType: 'EMAIL_GMAIL' }],
    };
  }

  function statuses(): (string | undefined)[] {
    return Array.from(view.querySelectorAll('tbody yep-status-chip'), (element) =>
      element.textContent?.trim(),
    );
  }

  it('muestra los estados, el avance y los enlaces del negocio y de ayuda', async () => {
    mount();
    expect(view.querySelector('[aria-busy="true"]')).not.toBeNull();
    data({
      ...completedData(),
      bankAccounts: [{ isActive: true, locationIds: ['missing-location'] }],
      members: [{ role: 'account_owner' }],
      requests: [{ role: 'account_staff' }],
      rules: [{ active: false, recipientPhone: '+573000000000' }],
      events: [],
    });
    await renderResult();

    expect(view.textContent).toContain('3 de 6');
    expect(view.textContent).toContain('Opcional');
    expect(statuses()).toEqual(['Hecho', 'Pendiente', 'Hecho', 'Hecho', 'Pendiente', 'Pendiente']);
    expect(view.querySelectorAll('tbody .step-status svg')).toHaveLength(6);
    expect(
      Array.from(view.querySelectorAll('a[yepButton]'), (link) => link.getAttribute('href')),
    ).toEqual(
      ['notifiers', 'accounts', 'locations', 'employees', 'notification-routing', 'dashboard'].map(
        (section) => `/businesses/${BUSINESS_ID}/${section}`,
      ),
    );
    expect(
      Array.from(view.querySelectorAll('.guide-link'), (link) => link.getAttribute('href')),
    ).toEqual([
      '/help/notificador-correo',
      '/help/cuentas-bancarias',
      '/help/sedes',
      '/help/empleados-y-roles',
      '/help/avisos-whatsapp',
      '/help/panel-de-control',
    ]);
  });

  it('deja pendiente un notificador desactivado o sin señal reciente', async () => {
    mount();
    data({
      notifiers: [
        { active: false, type: 'phone_app', lastSeenAt: new Date().toISOString() },
        { active: true, type: 'desktop_app', lastSeenAt: '2020-01-01T00:00:00.000Z' },
      ],
    });
    await renderResult();

    expect(statuses()).toEqual(Array(6).fill('Pendiente'));
    expect(view.textContent).toContain('0 de 6');
  });

  it.each([
    { alerts: [], expected: 'Hecho' },
    { alerts: [{ type: 'gmail_credentials' }], expected: 'Pendiente' },
  ])(
    'usa la salud del canal de Gmail para el notificador de correo ($expected)',
    async ({ alerts, expected }) => {
      mount();
      data({ notifiers: [{ active: true, type: 'email_gmail' }] });
      get('/dashboard/summary').flush({ alerts });
      await renderResult();

      expect(statuses()[0]).toBe(expected);
    },
  );

  it('colapsa al completar los seis pasos y recuerda ocultarlo solo para ese negocio', async () => {
    mount();
    data(completedData());
    await renderResult();

    expect(view.textContent).toContain('Todo listo');
    expect(view.textContent).toContain('6 de 6');
    expect(view.querySelector('table')).toBeNull();
    view.querySelector<HTMLButtonElement>('yep-button button')?.click();
    render();
    expect(view.querySelector('yep-card')).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('true');

    fixture.destroy();
    mount();
    expect(view.querySelector('yep-card')).toBeNull();

    activeId.set(OTHER_BUSINESS_ID);
    membership.set({ businessAccountId: OTHER_BUSINESS_ID, role: 'account_owner' });
    fixture.componentRef.setInput('businessId', OTHER_BUSINESS_ID);
    render();
    data();
    await renderResult();
    expect(view.textContent).toContain('0 de 6');
  });

  it('permite ocultarlo cuando solo queda la invitación opcional', async () => {
    mount();
    data({ ...completedData(), members: [{ role: 'account_owner' }] });
    await renderResult();

    expect(view.textContent).toContain('5 de 6');
    expect(statuses()[3]).toBe('Pendiente');
    expect(view.querySelector('yep-button button')?.textContent?.trim()).toBe('Ocultar');
  });

  it('solo consulta y muestra el checklist para el dueño del negocio activo', () => {
    membership.set({ businessAccountId: BUSINESS_ID, role: 'account_staff' });
    mount();
    expect(view.querySelector('yep-card')).toBeNull();

    membership.set(null);
    render();
    expect(view.querySelector('yep-card')).toBeNull();

    membership.set({ businessAccountId: BUSINESS_ID, role: 'account_owner' });
    fixture.componentRef.setInput('businessId', OTHER_BUSINESS_ID);
    render();
    expect(view.querySelector('yep-card')).toBeNull();
  });

  it('no consulta el resumen de Gmail del nuevo negocio cuando llega una respuesta del anterior', () => {
    mount();
    const notifiers = get('/notifiers');
    const pending = http.match(() => true);

    activeId.set(OTHER_BUSINESS_ID);
    membership.set({ businessAccountId: OTHER_BUSINESS_ID, role: 'account_staff' });
    fixture.componentRef.setInput('businessId', OTHER_BUSINESS_ID);
    notifiers.flush({ notifiers: [{ active: true, type: 'email_gmail' }] });
    http.expectNone((request) => request.url.endsWith('/dashboard/summary'));

    fixture.destroy();
    expect(pending.every((request) => request.cancelled)).toBe(true);
  });
});
