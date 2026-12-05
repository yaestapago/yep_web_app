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
const EXPLAINER_KEY = `yep:explainer-seen:${BUSINESS_ID}`;
const PAYMENT = {
  sourceType: 'EMAIL_GMAIL',
  status: 'processed',
  linkedTransactionId: 'payment',
  reportedBankAccountId: 'bank-account',
  normalized: { amount: 48000 },
  notifierId: 'email-notifier',
};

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
    localStorage.removeItem(EXPLAINER_KEY);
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
    localStorage.removeItem(EXPLAINER_KEY);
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
      emailEvents?: object[];
    } = {},
  ): void {
    const business = `/business-accounts/${activeId()}`;
    get('/notifiers').flush({ notifiers: options.notifiers ?? [] });
    if (options.emailEvents) {
      const email = http.expectOne((request) => request.params.get('sourceType') === 'EMAIL_GMAIL');
      expect(email.request.url).toMatch(/\/source-events$/);
      expect(email.request.params.get('status')).toBe('processed');
      expect(email.request.headers.get('x-business-account-id')).toBe(activeId());
      email.flush({ sourceEvents: options.emailEvents });
    }
    get(`${business}/locations`).flush({ locations: options.locations ?? [] });
    get(`${business}/bank-accounts`).flush({ bankAccounts: options.bankAccounts ?? [] });
    get(`${business}/members`).flush({ memberships: options.members ?? [] });
    get(`${business}/membership-requests`).flush({ memberships: options.requests ?? [] });
    get('/notifications-routing').flush({ rules: options.rules ?? [] });

    const events = get('/source-events');
    expect(events.request.params.get('limit')).toBe('100');
    expect(events.request.params.get('status')).toBe('processed');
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
      bankAccounts: [{ id: 'bank-account', bankId: 'bancolombia', isActive: true, locationIds: ['shop'] }],
      members: [{ role: 'account_owner', cellphoneNumber: '+57 300 000 0000' }, { role: 'account_staff' }],
      rules: [{ active: true, bankId: 'bancolombia', bankAccountIds: [], recipientPhone: '+573000000000' }],
      events: [PAYMENT],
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

  it('muestra el video explicativo hasta que el dueño toca «Ya lo vi»', async () => {
    mount();
    data({ ...completedData(), events: [] });
    await renderResult();

    expect(view.querySelector('[data-cy="setup-explainer"] app-help-video')).not.toBeNull();
    const seen = Array.from(view.querySelectorAll<HTMLButtonElement>('yep-button button')).find(
      (button) => button.textContent?.trim() === 'Ya lo vi',
    );
    seen?.click();
    render();

    expect(view.querySelector('[data-cy="setup-explainer"]')).toBeNull();
    expect(localStorage.getItem(EXPLAINER_KEY)).toBe('true');
    expect(view.querySelector('table')).not.toBeNull();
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
    { emailEvents: [], expected: 'Por comprobar' },
    { emailEvents: [{ ...PAYMENT, notifierId: 'otro-correo' }], expected: 'Por comprobar' },
    { emailEvents: [{ ...PAYMENT, status: 'failed' }], expected: 'Por comprobar' },
    { emailEvents: [PAYMENT], expected: 'Hecho' },
  ])(
    'comprueba el reenvío con un ingreso válido del notificador activo ($expected)',
    async ({ emailEvents, expected }) => {
      mount();
      data({
        notifiers: [{ id: PAYMENT.notifierId, active: true, type: 'email_gmail' }],
        emailEvents,
      });
      await renderResult();

      expect(statuses()[0]).toBe(expected);
      expect(statuses()[5]).toBe(expected === 'Hecho' ? 'Hecho' : 'Pendiente');
      if (expected === 'Por comprobar') expect(view.textContent).toContain('Reenvío de correo');
    },
  );

  it('exige un aviso procesado, enlazado y con cuenta y monto reconocidos', async () => {
    mount();
    data({
      events: [
        { ...PAYMENT, status: 'failed' },
        { ...PAYMENT, status: 'processing' },
        { ...PAYMENT, status: 'needs_review' },
        { ...PAYMENT, linkedTransactionId: undefined },
        { ...PAYMENT, reportedBankAccountId: undefined },
        { ...PAYMENT, normalized: { amount: 0 } },
      ],
    });
    await renderResult();
    expect(statuses()[5]).toBe('Pendiente');
  });

  it('encuentra un pago válido aunque los avisos más recientes no tengan cuenta', async () => {
    mount();
    data({ events: [{ ...PAYMENT, reportedBankAccountId: undefined }, PAYMENT] });
    await renderResult();
    expect(statuses()[5]).toBe('Hecho');
  });

  it.each([
    { bankAccountIds: ['inactive'], bankId: 'bancolombia', phone: '+573000000000', expected: 'Pendiente' },
    { bankAccountIds: [], bankId: 'nequi', phone: '+573000000000', expected: 'Pendiente' },
    { bankAccountIds: [], bankId: 'bancolombia', phone: '+573000000001', expected: 'Pendiente' },
    { bankAccountIds: ['bank-account'], bankId: 'bancolombia', phone: '+573000000000', expected: 'Hecho' },
  ])(
    'exige que la regla cubra una cuenta activa y un teléfono de un miembro aprobado ($bankId, $phone, $expected)',
    async ({ bankAccountIds, bankId, phone, expected }) => {
      mount();
      const complete = completedData();
      data({
        bankAccounts: [...complete.bankAccounts, { id: 'inactive', bankId: 'bancolombia', isActive: false }],
        members: complete.members,
        requests: [{ role: 'account_staff', cellphoneNumber: '+573000000001' }],
        rules: [{ active: true, bankId, bankAccountIds, recipientPhone: phone }],
      });
      await renderResult();
      expect(statuses()[4]).toBe(expected);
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
    const complete = completedData();
    data({ ...complete, members: complete.members.filter((member) => member.role === 'account_owner') });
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

  it('no consulta correos del nuevo negocio cuando llega una respuesta del anterior', () => {
    mount();
    const notifiers = get('/notifiers');
    const pending = http.match(() => true);

    activeId.set(OTHER_BUSINESS_ID);
    membership.set({ businessAccountId: OTHER_BUSINESS_ID, role: 'account_staff' });
    fixture.componentRef.setInput('businessId', OTHER_BUSINESS_ID);
    notifiers.flush({ notifiers: [{ active: true, type: 'email_gmail' }] });
    http.expectNone((request) => request.params.get('sourceType') === 'EMAIL_GMAIL');

    fixture.destroy();
    expect(pending.every((request) => request.cancelled)).toBe(true);
  });
});
