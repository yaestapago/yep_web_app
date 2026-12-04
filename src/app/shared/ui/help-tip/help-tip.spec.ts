import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { HelpTip as HelpTipContent } from '../../../features/help/content/help.models';
import { HelpTip } from './help-tip';

const WITH_ARTICLE: HelpTipContent = {
  id: 'notificador',
  title: 'Notificador',
  body: 'Escucha los avisos de tu **banco** y nos los manda.',
  article: 'que-es-un-notificador',
};

const WITHOUT_ARTICLE: HelpTipContent = {
  id: 'nit-negocio',
  title: 'NIT',
  body: 'Número de identificación tributaria.',
};

@Component({
  imports: [HelpTip],
  template: `
    <button type="button" class="fuera">Fuera</button>
    <div class="fila" (click)="rowClicks = rowClicks + 1">
      <yep-help-tip [tip]="tip()" />
      <button type="button" class="adjacent" (click)="adjacentClicks = adjacentClicks + 1">¿Por qué?</button>
    </div>
    <yep-help-tip class="por-id" id="notificador" />
  `,
})
class Host {
  readonly tip = signal<HelpTipContent | null>(WITH_ARTICLE);
  rowClicks = 0;
  adjacentClicks = 0;
}

describe('HelpTip', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;

  const trigger = () => el.querySelector<HTMLButtonElement>('.fila .yep-help-tip__trigger')!;
  const panel = () => el.querySelector<HTMLElement>('.fila .yep-help-tip__panel');

  async function openTip(): Promise<void> {
    trigger().click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    el = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty('--space-2');
  });

  it('muestra un botón accesible cerrado por defecto', () => {
    const button = trigger();
    expect(button.getAttribute('aria-label')).toBe('Más información: Notificador');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('type')).toBe('button');
    expect(panel()).toBeNull();
  });

  it('abre el popover con título, cuerpo en negrita y enlace a la guía', async () => {
    await openTip();

    const dialog = panel()!;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(dialog.id);

    const titleId = dialog.getAttribute('aria-labelledby')!;
    expect(el.querySelector(`#${titleId}`)?.textContent?.trim()).toBe('Notificador');
    expect(dialog.querySelector('.yep-help-tip__body strong')?.textContent).toBe('banco');
    expect(dialog.querySelector('.yep-help-tip__body')?.innerHTML).not.toContain('**');

    const link = dialog.querySelector<HTMLAnchorElement>('[data-cy="help-tip-article"]')!;
    expect(link.textContent).toContain('Ver guía completa');
    expect(link.getAttribute('href')).toBe('/help/que-es-un-notificador');
  });

  it('no dispara el clic del contenedor', async () => {
    await openTip();
    expect(fixture.componentInstance.rowClicks).toBe(0);
  });

  it('permite activar el control contiguo sin abrir ni reabrir el tip', async () => {
    const adjacent = el.querySelector<HTMLButtonElement>('.adjacent')!;
    adjacent.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();

    await openTip();
    adjacent.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.adjacentClicks).toBe(2);
  });

  it('usa el viewport visual con desplazamiento y limita el alto al lado con más espacio', async () => {
    const viewport = Object.assign(new EventTarget(), {
      offsetLeft: 25,
      offsetTop: 90,
      width: 250,
      height: 200,
    });
    vi.stubGlobal('visualViewport', viewport);
    document.documentElement.style.setProperty('--space-2', '8px');
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue(new DOMRect(225, 210, 40, 40));
    await openTip();

    const dialog = panel()!;
    Object.defineProperties(dialog, {
      offsetWidth: { get: () => 220 },
      offsetHeight: { get: () => 180 },
      clientHeight: { get: () => 178 },
      scrollHeight: { get: () => 318 },
    });
    viewport.dispatchEvent(new Event('resize'));

    expect(dialog.style.left).toBe('47px');
    expect(dialog.style.top).toBe('98px');
    expect(dialog.style.maxHeight).toBe('104px');
    expect(dialog.style.maxWidth).toBe('234px');
    expect(dialog.querySelector('[data-cy="help-tip-article"]')).not.toBeNull();
  });

  it('prefiere abrir debajo cuando el contenido cabe', async () => {
    const viewport = Object.assign(new EventTarget(), {
      offsetLeft: 0,
      offsetTop: 0,
      width: 400,
      height: 400,
    });
    vi.stubGlobal('visualViewport', viewport);
    document.documentElement.style.setProperty('--space-2', '8px');
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue(new DOMRect(150, 188, 40, 40));
    await openTip();

    const dialog = panel()!;
    Object.defineProperty(dialog, 'scrollHeight', { get: () => 100 });
    viewport.dispatchEvent(new Event('scroll'));

    expect(dialog.style.top).toBe('236px');
    expect(dialog.style.maxHeight).toBe('156px');
  });

  it('sin guía no muestra el enlace', async () => {
    fixture.componentInstance.tip.set(WITHOUT_ARTICLE);
    fixture.detectChanges();
    await openTip();
    expect(panel()!.querySelector('[data-cy="help-tip-article"]')).toBeNull();
  });

  it('se cierra con Escape y devuelve el foco al ícono', async () => {
    await openTip();
    panel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('se cierra con clic fuera', async () => {
    await openTip();
    el.querySelector<HTMLButtonElement>('.fuera')!.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('se cierra con el botón Cerrar y al volver a tocar el ícono', async () => {
    await openTip();
    panel()!.querySelector<HTMLButtonElement>('.yep-help-tip__close')!.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();

    await openTip();
    trigger().click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('resuelve el tip por id desde el catálogo y no deja el id en el DOM', () => {
    const host = el.querySelector<HTMLElement>('yep-help-tip.por-id')!;
    expect(host.hasAttribute('id')).toBe(false);
    const label = host.querySelector('.yep-help-tip__trigger')?.getAttribute('aria-label');
    expect(label).toMatch(/^Más información: .+/);
  });

  it('sin tip no pinta nada', () => {
    fixture.componentInstance.tip.set(null);
    fixture.detectChanges();
    expect(trigger()).toBeNull();
  });
});
