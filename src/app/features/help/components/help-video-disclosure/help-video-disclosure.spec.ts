import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { EMAIL_NOTIFIER_VIDEO } from '../../content/help-videos';
import { HelpVideoDisclosure } from './help-video-disclosure';

@Component({
  imports: [HelpVideoDisclosure],
  template: `
    <app-help-video-disclosure
      [video]="video"
      label="¿Cómo se configura el notificador de correo?"
      playLabel="Mira el paso a paso"
      duration="1:27"
      [variant]="variant()"
      [waitForMedia]="waitForMedia()"
    >
      <a class="projected" href="/help">¿Cómo se hace?</a>
    </app-help-video-disclosure>
  `,
})
class Host {
  readonly video = EMAIL_NOTIFIER_VIDEO;
  readonly variant = signal<'card' | 'inline'>('card');
  readonly waitForMedia = signal(false);
}

describe('HelpVideoDisclosure', () => {
  let play: ReturnType<typeof vi.spyOn>;
  let pause: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  function mount(variant: 'card' | 'inline', waitForMedia = false) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.variant.set(variant);
    fixture.componentInstance.waitForMedia.set(waitForMedia);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const host = root.querySelector<HTMLElement>('app-help-video-disclosure')!;
    const video = root.querySelector('video')!;
    const trigger = () => host.querySelector<HTMLButtonElement>('button');
    const panel = () => host.querySelector<HTMLElement>('.video-disclosure__panel')!;
    return {
      fixture,
      host,
      video,
      trigger,
      panel,
      click() {
        trigger()!.click();
        fixture.detectChanges();
      },
      loaded() {
        video.dispatchEvent(new Event('loadedmetadata'));
        fixture.detectChanges();
      },
    };
  }

  it('card: miniatura, título y acción en un solo botón que reproduce y pausa', () => {
    const view = mount('card');
    const button = view.trigger()!;

    expect(view.host.querySelector('.video-disclosure__thumb img')?.getAttribute('src')).toBe(
      EMAIL_NOTIFIER_VIDEO.poster,
    );
    expect(button.textContent).toContain('¿Cómo se configura el notificador de correo?');
    expect(button.textContent).toContain('Mira el paso a paso');
    expect(button.textContent).toContain('· 1:27');
    expect(view.host.querySelector('.projected')).toBeNull();
    expect(view.panel().hidden).toBe(true);

    view.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(view.panel().id);
    expect(view.panel().hidden).toBe(false);
    expect(play).toHaveBeenCalledOnce();

    view.click();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(view.panel().hidden).toBe(true);
    expect(pause).toHaveBeenCalledOnce();
  });

  it('inline: enlace pequeño sin miniatura junto al contenido proyectado; el video abre debajo', () => {
    const view = mount('inline');
    const button = view.trigger()!;
    const projected = view.host.querySelector('.projected')!;

    expect(view.host.querySelector('img')).toBeNull();
    expect(button.textContent).toContain('Mira el paso a paso');
    expect(button.textContent).toContain('· 1:27');
    expect(button.parentElement?.parentElement).toBe(projected.parentElement);
    expect(view.panel().hidden).toBe(true);

    view.click();
    expect(play).toHaveBeenCalledOnce();
    expect(view.panel().hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.textContent).toContain('Cerrar video');
    expect(button.textContent).not.toContain('1:27');
  });

  it('con waitForMedia oculta el acceso hasta que carga el video y lo quita si falla', () => {
    const card = mount('card', true);
    expect(card.host.hidden).toBe(true);
    card.loaded();
    expect(card.host.hidden).toBe(false);
    card.video.dispatchEvent(new Event('error'));
    card.fixture.detectChanges();
    expect(card.host.hidden).toBe(true);

    const inline = mount('inline', true);
    expect(inline.trigger()).toBeNull();
    expect(inline.host.querySelector('.projected')).not.toBeNull();
    inline.loaded();
    expect(inline.trigger()).not.toBeNull();
  });

  it.each(['card', 'inline'] as const)(
    '%s: los subtítulos existen pero arrancan apagados (sin «default»)',
    (variant) => {
      const view = mount(variant);
      const track = view.video.querySelector('track')!;

      expect(track.getAttribute('src')).toBe(EMAIL_NOTIFIER_VIDEO.captions);
      expect(track.getAttribute('kind')).toBe('captions');
      expect(track.hasAttribute('default')).toBe(false);

      view.click();
      expect(track.hasAttribute('default')).toBe(false);
      expect(Array.from(view.video.textTracks).some((t) => t.mode === 'showing')).toBe(false);
    },
  );
});
