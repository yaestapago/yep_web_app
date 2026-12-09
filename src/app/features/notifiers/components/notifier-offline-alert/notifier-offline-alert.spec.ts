import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import type {
  Notifier,
  NotifierOfflineAlert as OfflineAlertConfig,
} from '../../../../shared/models/notifier.models';
import { NotifiersApiService } from '../../services/notifiers-api.service';
import {
  NotifierOfflineAlert,
  hourLabel,
  minutesLabel,
  offlineAlertSummary,
  phoneLabel,
} from './notifier-offline-alert';

function alert(overrides: Partial<OfflineAlertConfig> = {}): OfflineAlertConfig {
  return {
    enabled: true,
    phones: ['573001234567'],
    afterMinutes: 30,
    quietStartHour: null,
    quietEndHour: null,
    lastAlertAt: null,
    ...overrides,
  };
}

function notifier(overrides: Partial<Notifier> = {}): Notifier {
  return {
    id: 'n1',
    accountId: 'a1',
    type: 'phone_app',
    displayName: 'Caja',
    bankIds: [],
    bankAccountIds: [],
    allowedBreBKeys: [],
    bankAccounts: [],
    watchedPackages: [],
    active: true,
    pairingVersion: 1,
    pairedDevice: { deviceId: 'd1', pairedAt: '2026-10-01T12:00:00.000Z' },
    deviceHistory: [],
    isOnline: true,
    offlineAlert: alert({ enabled: false, phones: [] }),
    createdAt: '2026-10-01T12:00:00.000Z',
    updatedAt: '2026-10-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('NotifierOfflineAlert — textos', () => {
  it('formatea minutos, horas y números', () => {
    expect(minutesLabel(30)).toBe('30 min');
    expect(minutesLabel(60)).toBe('1 hora');
    expect(minutesLabel(240)).toBe('4 horas');
    expect(hourLabel(0)).toBe('12 a. m.');
    expect(hourLabel(21)).toBe('9 p. m.');
    expect(phoneLabel('573001234567')).toBe('+57 300 123 4567');
    expect(phoneLabel('13464462232')).toBe('+13464462232');
  });

  it('resume la configuración guardada', () => {
    expect(offlineAlertSummary(alert({ enabled: false }))).toContain('solo lo verás en el panel');
    expect(
      offlineAlertSummary(alert({ afterMinutes: 60, quietStartHour: 21, quietEndHour: 6 })),
    ).toBe(
      'Le escribimos a +57 300 123 4567 si pasa 1 hora sin conectarse. No avisamos de 9 p. m. a 6 a. m.',
    );
  });
});

describe('NotifierOfflineAlert — tarjeta del celular', () => {
  let api: {
    setOfflineAlert: ReturnType<typeof vi.fn>;
    testOfflineAlert: ReturnType<typeof vi.fn>;
  };

  function create(n: Notifier, canManage = true): ComponentFixture<NotifierOfflineAlert> {
    api = {
      setOfflineAlert: vi.fn(() => of({ notifier: n })),
      testOfflineAlert: vi.fn(() => of({ sent: 1, failed: 0 })),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: NotifiersApiService, useValue: api }],
    });
    const fixture = TestBed.createComponent(NotifierOfflineAlert);
    fixture.componentRef.setInput('notifier', n);
    fixture.componentRef.setInput('canManage', canManage);
    fixture.detectChanges();
    return fixture;
  }

  it('no se muestra en el notificador de correo', () => {
    const fixture = create(notifier({ type: 'email_gmail', offlineAlert: null }));
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="offline-alert"]'),
    ).toBeNull();
  });

  it('al activarlo abre el formulario sin guardar todavía', () => {
    const fixture = create(notifier());
    fixture.componentInstance.onToggle(true);
    fixture.detectChanges();

    expect(fixture.componentInstance.editing()).toBe(true);
    expect(api.setOfflineAlert).not.toHaveBeenCalled();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="offline-alert-form"]'),
    ).not.toBeNull();
  });

  it('guarda números, minutos y horas de silencio', () => {
    const fixture = create(notifier());
    const panel = fixture.componentInstance;
    panel.openEditor();
    panel.onPhoneChange(0, {
      countryCode: '57',
      nationalNumber: '3001234567',
      e164: '+573001234567',
    });
    panel.addPhone();
    panel.onPhoneChange(1, {
      countryCode: '57',
      nationalNumber: '3109998877',
      e164: '+573109998877',
    });
    panel.afterMinutes.set('60');
    panel.quietEnabled.set(true);
    panel.quietStart.set('22');
    panel.quietEnd.set('6');

    panel.submit();

    expect(api.setOfflineAlert).toHaveBeenCalledWith('n1', {
      enabled: true,
      phones: ['573001234567', '573109998877'],
      afterMinutes: 60,
      quietStartHour: 22,
      quietEndHour: 6,
    });
  });

  it('no deja guardar sin números ni con horas de silencio iguales', () => {
    const fixture = create(notifier());
    const panel = fixture.componentInstance;
    panel.openEditor();
    expect(panel.canSave()).toBe(false);

    panel.onPhoneChange(0, {
      countryCode: '57',
      nationalNumber: '3001234567',
      e164: '+573001234567',
    });
    expect(panel.canSave()).toBe(true);

    panel.quietEnabled.set(true);
    panel.quietStart.set('5');
    panel.quietEnd.set('5');
    expect(panel.canSave()).toBe(false);
  });

  it('al desactivarlo guarda conservando los números', () => {
    const fixture = create(notifier({ offlineAlert: alert() }));
    fixture.componentInstance.onToggle(false);
    expect(api.setOfflineAlert).toHaveBeenCalledWith('n1', {
      enabled: false,
      phones: ['573001234567'],
      afterMinutes: 30,
      quietStartHour: null,
      quietEndHour: null,
    });
  });

  it('manda el mensaje de prueba y confirma', () => {
    const fixture = create(notifier({ offlineAlert: alert() }));
    fixture.componentInstance.sendTest();
    fixture.detectChanges();
    expect(api.testOfflineAlert).toHaveBeenCalledWith('n1');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Revisa el WhatsApp de esos números',
    );
  });

  it('sin permiso de dueño solo muestra el estado', () => {
    const fixture = create(notifier({ offlineAlert: alert() }), false);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('yep-toggle')).toBeNull();
    expect(el.textContent).toContain('Le escribimos a +57 300 123 4567');
  });
});
