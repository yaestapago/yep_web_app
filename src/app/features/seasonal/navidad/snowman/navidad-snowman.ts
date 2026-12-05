import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';

import {
  NAVIDAD_RANDOM,
  SNOWMAN_DEMO_TIMING,
  SNOWMAN_TIMING,
  SNOWMAN_PHRASES,
  SnowmanTiming,
  pickPhrase,
} from '../navidad.config';
import { NavidadDirector } from '../navidad-director';

export type SnowmanPhase = 'idle' | 'walking' | 'waving';
export type SnowmanDirection = 'ltr' | 'rtl';
/** Dónde se ancla el globo: centrado, o hacia adentro si el muñeco está cerca de un borde. */
export type SnowmanBubbleAlign = 'center' | 'start' | 'end';

/**
 * Muñeco de nieve que cruza la parte inferior de la pantalla de vez en cuando: la primera vez a
 * los 15–25 s y luego cada 2–4 min. Uno de cada tres se detiene a mitad de camino a saludar y dice
 * una frase de `SNOWMAN_PHRASES` (también al tocarlo).
 * El cruce es una animación CSS; aquí solo se programan las fases con temporizadores (que se
 * limpian al destruir). Pasa por detrás de los botones flotantes y de los modales (z-index 12).
 * Nunca sale a la vez que Santa: pide el escenario al NavidadDirector y, si está ocupado, espera.
 */
@Component({
  selector: 'yep-navidad-snowman',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navidad-snowman.html',
  styleUrl: './navidad-snowman.scss',
  host: { 'aria-hidden': 'true' },
})
export class NavidadSnowman {
  /** Tiempos cortos para revisarlo (`?navidad=demo`). */
  readonly demo = input(false);

  private readonly document = inject(DOCUMENT);
  private readonly random = inject(NAVIDAD_RANDOM);
  private readonly director = inject(NavidadDirector);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  readonly phase = signal<SnowmanPhase>('idle');
  readonly direction = signal<SnowmanDirection>('ltr');
  readonly walkMs = signal(SNOWMAN_TIMING.walkMinMs);
  readonly bubble = signal(false);
  readonly phrase = signal('');
  readonly bubbleAlign = signal<SnowmanBubbleAlign>('center');

  constructor() {
    afterNextRender(() => this.scheduleNext(true));
    inject(DestroyRef).onDestroy(() => {
      this.clearTimers();
      this.director.release('snowman');
    });
  }

  /** Al tocarlo dice una frase durante `bubbleMs`; cerca de un borde, el globo se abre hacia adentro. */
  greet(event?: Event): void {
    if (this.bubble() || this.phase() === 'idle') return;
    this.bubbleAlign.set(this.alignFor(event));
    this.say();
    this.later(this.timing().bubbleMs, () => this.bubble.set(false));
  }

  private say(): void {
    this.phrase.set(pickPhrase(SNOWMAN_PHRASES, this.phrase(), this.random));
    this.bubble.set(true);
  }

  private alignFor(event?: Event): SnowmanBubbleAlign {
    const target = event?.currentTarget;
    const width = this.document.defaultView?.innerWidth ?? 0;
    if (!(target instanceof Element) || !width) return 'center';
    const rect = target.getBoundingClientRect();
    const middle = rect.left + rect.width / 2;
    if (middle < width / 3) return 'start';
    if (middle > (width * 2) / 3) return 'end';
    return 'center';
  }

  private timing(): SnowmanTiming {
    return this.demo() ? SNOWMAN_DEMO_TIMING : SNOWMAN_TIMING;
  }

  private between(min: number, max: number): number {
    return Math.round(min + (max - min) * this.random());
  }

  private scheduleNext(first: boolean): void {
    const timing = this.timing();
    const delay = first
      ? this.between(timing.firstMinMs, timing.firstMaxMs)
      : this.between(timing.intervalMinMs, timing.intervalMaxMs);
    this.later(delay, () => this.walk());
  }

  private walk(): void {
    // Con la pestaña oculta nadie lo ve: se salta este turno.
    if (this.document.hidden) {
      this.director.release('snowman');
      this.scheduleNext(false);
      return;
    }
    const timing = this.timing();
    // Santa está volando (o le toca a él): espera y vuelve a intentarlo.
    if (!this.director.claim('snowman')) {
      this.later(timing.retryMs, () => this.walk());
      return;
    }
    const walkMs = this.between(timing.walkMinMs, timing.walkMaxMs);
    const waves = this.random() < timing.waveChance;
    this.walkMs.set(walkMs);
    this.direction.set(this.random() < 0.5 ? 'ltr' : 'rtl');
    this.phase.set('walking');

    let total = walkMs;
    if (waves) {
      const middle = Math.round(walkMs / 2);
      this.later(middle, () => {
        this.phase.set('waving');
        this.bubbleAlign.set('center');
        this.say();
      });
      this.later(middle + timing.waveMs, () => {
        this.phase.set('walking');
        this.bubble.set(false);
      });
      total += timing.waveMs;
    }
    this.later(total, () => {
      this.phase.set('idle');
      this.bubble.set(false);
      this.director.release('snowman');
      this.scheduleNext(false);
    });
  }

  private later(ms: number, run: () => void): void {
    const id = setTimeout(() => {
      this.timers.delete(id);
      run();
    }, ms);
    this.timers.add(id);
  }

  private clearTimers(): void {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }
}
