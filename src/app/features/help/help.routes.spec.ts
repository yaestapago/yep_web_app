import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../app.routes';
import { AuthSessionService } from '../../core/services/auth-session.service';

/** Cliente con sesión y sin negocio (onboarding): ve el Centro de ayuda sin shell. */
describe('Rutas del Centro de ayuda sin negocio', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthSessionService,
          useValue: {
            isAuthenticated: () => true,
            isInternalOpsUser: () => false,
            ensureActiveBusiness: () => false,
          },
        },
      ],
    });
  });

  it.each([
    ['/help', '/help'],
    ['/help/primeros-pasos', '/help/primeros-pasos'],
    ['/ayuda', '/help'],
    ['/ayuda/primeros-pasos', '/help/primeros-pasos'],
  ])('%s abre %s', async (url, expected) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(TestBed.inject(Router).url).toBe(expected);
  });
});

/** Sin sesión (enlace desde YEP Notifyer): el Centro de ayuda es público, sin pasar por login. */
describe('Rutas del Centro de ayuda sin sesión', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthSessionService,
          useValue: {
            isAuthenticated: () => false,
            isInternalOpsUser: () => false,
            ensureActiveBusiness: () => false,
          },
        },
      ],
    });
  });

  it.each([
    ['/help/notificador-no-recibe', '/help/notificador-no-recibe'],
    ['/ayuda/notificador-celular', '/help/notificador-celular'],
  ])('%s abre %s', async (url, expected) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(TestBed.inject(Router).url).toBe(expected);
  });
});
