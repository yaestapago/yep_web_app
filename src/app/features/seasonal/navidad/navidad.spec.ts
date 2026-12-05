import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { Navidad } from './navidad';
import { NAVIDAD_CONFIG, NAVIDAD_CONFIG_TOKEN, NAVIDAD_NOW, NavidadConfig } from './navidad.config';

const ENTRY_ONLY: NavidadConfig = { ...NAVIDAD_CONFIG, snowEverywhere: false };

@Component({ template: '' })
class EmptyPage {}

const DURING = new Date(2026, 11, 15, 10, 0, 0);

describe('Navidad', () => {
  let reducedMotion = false;
  const view = document.defaultView as unknown as { matchMedia?: unknown };

  async function render(
    url: string,
    now = DURING,
    config: NavidadConfig = NAVIDAD_CONFIG,
  ): Promise<ComponentFixture<Navidad>> {
    TestBed.configureTestingModule({
      imports: [Navidad],
      providers: [
        provideRouter([
          { path: 'login', component: EmptyPage },
          { path: 'onboarding', component: EmptyPage },
          { path: 'businesses', component: EmptyPage },
        ]),
        { provide: NAVIDAD_NOW, useValue: () => now },
        { provide: NAVIDAD_CONFIG_TOKEN, useValue: config },
      ],
    });
    const fixture = TestBed.createComponent(Navidad);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const query = (fixture: ComponentFixture<Navidad>, selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(selector);

  beforeEach(() => {
    reducedMotion = false;
    // jsdom no implementa canvas ni matchMedia.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    Object.defineProperty(view, 'matchMedia', {
      configurable: true,
      value: (media: string) => ({
        matches: media.includes('reduce') && reducedMotion,
        media,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
  });

  afterEach(() => {
    delete view.matchMedia;
    vi.restoreAllMocks();
  });

  it('en pantallas de entrada monta nieve, guirnalda, muñeco y Santa', async () => {
    const fixture = await render('/login');
    expect(query(fixture, 'yep-navidad-santa')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-snow canvas')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-garland .garland--animated')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-snowman')).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).getAttribute('aria-hidden')).toBe('true');
  });

  it('también en el onboarding de crear negocio', async () => {
    const fixture = await render('/onboarding');
    expect(query(fixture, 'yep-navidad-snow')).toBeTruthy();
  });

  it('con snowEverywhere (configuración actual) también hay nieve y guirnalda en el trabajo', async () => {
    const fixture = await render('/businesses');
    expect(query(fixture, 'yep-navidad-snow canvas')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-garland')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-snowman')).toBeTruthy();
  });

  it('solo en entrada: en pantallas de trabajo no monta nieve ni guirnalda, solo el muñeco', async () => {
    const fixture = await render('/businesses', DURING, ENTRY_ONLY);
    expect(query(fixture, 'yep-navidad-snow')).toBeNull();
    expect(query(fixture, 'yep-navidad-garland')).toBeNull();
    expect(query(fixture, 'yep-navidad-snowman')).toBeTruthy();
  });

  it('no monta nada antes de la temporada (ni a Santa)', async () => {
    const fixture = await render('/login', new Date(2026, 10, 30, 12, 0, 0));
    expect(query(fixture, 'yep-navidad-santa')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).children.length).toBe(0);
  });

  it('no monta nada desde el 7 de enero (ni a Santa)', async () => {
    const fixture = await render('/login', new Date(2027, 0, 7, 0, 0, 1));
    expect(query(fixture, 'yep-navidad-santa')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).children.length).toBe(0);
  });

  it('con prefers-reduced-motion apaga nieve, parpadeo, muñeco y Santa', async () => {
    reducedMotion = true;
    const fixture = await render('/login');
    expect(query(fixture, 'yep-navidad-santa')).toBeNull();
    expect(query(fixture, 'yep-navidad-snow')).toBeNull();
    expect(query(fixture, 'yep-navidad-snowman')).toBeNull();
    expect(query(fixture, 'yep-navidad-garland .garland')).toBeTruthy();
    expect(query(fixture, 'yep-navidad-garland .garland--animated')).toBeNull();
  });

  it('solo en entrada: la nieve se va al navegar a una pantalla de trabajo', async () => {
    const fixture = await render('/login', DURING, ENTRY_ONLY);
    expect(query(fixture, 'yep-navidad-snow')).toBeTruthy();
    await TestBed.inject(Router).navigateByUrl('/businesses');
    fixture.detectChanges();
    expect(query(fixture, 'yep-navidad-snow')).toBeNull();
  });
});
