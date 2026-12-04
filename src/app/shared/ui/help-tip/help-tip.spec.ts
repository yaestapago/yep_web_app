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
    </div>
    <yep-help-tip class="por-id" id="notificador" />
  `,
})
class Host {
  readonly tip = signal<HelpTipContent | null>(WITH_ARTICLE);
  rowClicks = 0;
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
