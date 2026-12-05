import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { SUPPORT_WHATSAPP_URL } from '../../../../shared/constants/legal.constants';
import { AndroidNotifierRequest } from './android-notifier-request';

const EMAIL_STORAGE_KEY = 'yep:android-notifier:play-email';
const EMAIL = 'caja+play@example.com';
const BUSINESS = 'Café & Pan';

describe('AndroidNotifierRequest', () => {
  const activeMembership = signal<{ businessAccount: { name: string } } | null>(null);

  beforeEach(() => {
    localStorage.removeItem(EMAIL_STORAGE_KEY);
    activeMembership.set({ businessAccount: { name: BUSINESS } });
    TestBed.configureTestingModule({
      providers: [{ provide: AuthSessionService, useValue: { activeMembership } }],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(EMAIL_STORAGE_KEY);
  });

  function mount() {
    const fixture = TestBed.createComponent(AndroidNotifierRequest);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const dialog = () => root.querySelector<HTMLElement>('[role="dialog"]');
    const input = () => dialog()!.querySelector('input')!;
    const trigger = root.querySelector('button')!;
    const click = (label: string) => {
      const button = Array.from(dialog()!.querySelectorAll<HTMLButtonElement>('footer button')).find(
        (candidate) => candidate.textContent?.trim() === label,
      );
      button!.click();
      fixture.detectChanges();
    };

    return {
      root,
      dialog,
      input,
      trigger,
      click,
      open() {
        trigger.click();
        fixture.detectChanges();
      },
      submit(value: string) {
        input().value = value;
        input().dispatchEvent(new Event('input', { bubbles: true }));
        click('Pedir por WhatsApp');
      },
    };
  }

  it('abre desde el disparador, enfoca el correo y devuelve el foco al cancelar o pulsar Escape', () => {
    const view = mount();
    expect(view.dialog()).toBeNull();
    expect(view.trigger.textContent).toContain('Pedir notificador Android');

    view.open();
    expect(view.dialog()?.getAttribute('aria-label')).toBe('Notificador para Android');
    expect(document.activeElement).toBe(view.input());
    expect(view.input().getAttribute('aria-invalid')).toBeNull();

    view.click('Cancelar');
    expect(view.dialog()).toBeNull();
    expect(document.activeElement).toBe(view.trigger);

    view.open();
    view.input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    TestBed.tick();
    expect(view.dialog()).toBeNull();
    expect(document.activeElement).toBe(view.trigger);
  });

  it('permite ver el error al salir del campo y limpia el estado al volver a abrir', () => {
    const view = mount();
    view.open();
    expect(view.input().value).toBe('');
    expect(view.input().getAttribute('aria-invalid')).toBeNull();
    expect(view.root.textContent).not.toContain('Escribe un correo válido.');

    view.input().blur();
    TestBed.tick();
    expect(view.input().getAttribute('aria-invalid')).toBe('true');

    view.click('Cancelar');
    view.open();
    expect(view.input().getAttribute('aria-invalid')).toBeNull();
  });

  it.each(['', 'sin-arroba'])('marca como inválido el correo %j', (value) => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const view = mount();
    view.open();

    view.submit(value);

    expect(view.input().getAttribute('aria-invalid')).toBe('true');
    expect(view.root.textContent).toContain('Escribe un correo válido.');
    expect(open).not.toHaveBeenCalled();
    expect(localStorage.getItem(EMAIL_STORAGE_KEY)).toBeNull();
  });

  it('abre WhatsApp con el mensaje codificado y muestra la confirmación', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const view = mount();
    view.open();

    view.submit(` ${EMAIL} `);

    const message = `Hola YEP, quiero el notificador Android para mi negocio ${BUSINESS}. Mi correo de Google Play es ${EMAIL}.`;
    expect(open).toHaveBeenCalledWith(
      `${SUPPORT_WHATSAPP_URL}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    );
    expect(view.root.textContent).toContain('Listo, te escribimos cuando te agreguemos.');
    expect(document.activeElement?.textContent?.trim()).toBe('Cerrar');
    expect(localStorage.getItem(EMAIL_STORAGE_KEY)).toBe(EMAIL);
    view.click('Cerrar');
    expect(view.dialog()).toBeNull();
    view.open();
    expect(view.input().value).toBe(EMAIL);
  });

  it('arma el mensaje cuando no hay un negocio activo', () => {
    activeMembership.set(null);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const view = mount();
    view.open();

    view.submit(EMAIL);

    const [url] = open.mock.calls[0];
    expect(new URL(url!).searchParams.get('text')).toBe(
      `Hola YEP, quiero el notificador Android para mi negocio. Mi correo de Google Play es ${EMAIL}.`,
    );
  });

  it('permite pedir el notificador si localStorage está bloqueado', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('', 'SecurityError');
    });

    const view = mount();
    view.open();
    expect(view.input().value).toBe('');
    view.submit(EMAIL);

    expect(open).toHaveBeenCalledOnce();
    expect(view.root.textContent).toContain('Listo, te escribimos cuando te agreguemos.');
  });
});
