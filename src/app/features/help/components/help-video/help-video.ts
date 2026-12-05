import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Video de ayuda con subtítulos. Si el archivo no existe o no carga (p. ej. aún no se ha
 * publicado), se oculta entero en vez de mostrar un reproductor roto, y avisa con `unavailable`.
 */
@Component({
  selector: 'app-help-video',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'failed()',
  },
  template: `
    @if (!failed()) {
      <video
        #video
        class="help-video"
        controls
        preload="metadata"
        playsinline
        [src]="src()"
        [attr.poster]="poster() || null"
        [attr.aria-label]="label() || null"
        (loadedmetadata)="available.emit()"
        (error)="onError()"
      >
        @if (captions()) {
          <track kind="captions" srclang="es" label="Español" default [src]="captions()" />
        }
        Tu navegador no puede reproducir este video.
      </video>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    :host([hidden]) {
      display: none;
    }
    .help-video {
      aspect-ratio: 16 / 9;
      background: var(--color-surface-muted);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-lg);
      display: block;
      height: auto;
      width: 100%;
    }
  `,
})
export class HelpVideo {
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  readonly src = input.required<string>();
  readonly captions = input<string | undefined>(undefined);
  readonly poster = input<string | undefined>(undefined);
  /** Nombre accesible del video (p. ej. "Video: cómo funciona YEP"). */
  readonly label = input('');

  /** El video no se pudo cargar y quedó oculto. */
  readonly unavailable = output<void>();
  readonly available = output<void>();

  protected readonly failed = signal(false);

  play(): void {
    void this.video()?.nativeElement.play()?.catch(() => {
      // Los controles nativos siguen disponibles si el navegador impide iniciar el video.
    });
  }

  pause(): void {
    this.video()?.nativeElement.pause();
  }

  protected onError(): void {
    if (!this.failed()) {
      this.failed.set(true);
      this.unavailable.emit();
    }
  }
}
