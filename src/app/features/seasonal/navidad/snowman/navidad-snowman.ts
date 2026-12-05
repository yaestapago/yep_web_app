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
  SnowmanTiming,
} from '../navidad.config';

export type SnowmanPhase = 'idle' | 'walking' | 'waving';
export type SnowmanDirection = 'ltr' | 'rtl';

/**
 * Muñeco de nieve que cruza la parte inferior de la pantalla de vez en cuando: la primera vez a
 * los 15–25 s y luego cada 2–4 min. Uno de cada tres se detiene a mitad de camino a saludar.
 * El cruce es una animación CSS; aquí solo se programan las fases con temporizadores (que se
 * limpian al destruir). Pasa por detrás de los botones flotantes y de los modales (z-index 12).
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
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  readonly phase = signal<SnowmanPhase>('idle');
  readonly direction = signal<SnowmanDirection>('ltr');
  readonly walkMs = signal(SNOWMAN_TIMING.walkMinMs);
  readonly bubble = signal(false);

  constructor() {
    afterNextRender(() => this.scheduleNext(true));
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  /** Al tocarlo dice «¡Felices fiestas!» durante 2 s. */
  greet(): void {
    if (this.bubble() || this.phase() === 'idle') return;
    this.bubble.set(true);
    this.later(this.timing().bubbleMs, () => this.bubble.set(false));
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
      this.scheduleNext(false);
      return;
    }
    const timing = this.timing();
    const walkMs = this.between(timing.walkMinMs, timing.walkMaxMs);
    const waves = this.random() < timing.waveChance;
    this.walkMs.set(walkMs);
    this.direction.set(this.random() < 0.5 ? 'ltr' : 'rtl');
    this.phase.set('walking');

    let total = walkMs;
    if (waves) {
      const middle = Math.round(walkMs / 2);
      this.later(middle, () => this.phase.set('waving'));
      this.later(middle + timing.waveMs, () => this.phase.set('walking'));
      total += timing.waveMs;
    }
    this.later(total, () => {
      this.phase.set('idle');
      this.bubble.set(false);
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
