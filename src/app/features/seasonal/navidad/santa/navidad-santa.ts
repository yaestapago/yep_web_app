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

import { NavidadDirector } from '../navidad-director';
import {
  NAVIDAD_RANDOM,
  SANTA_DEMO_TIMING,
  SANTA_PHRASES,
  SANTA_TIMING,
  SantaTiming,
  pickPhrase,
} from '../navidad.config';

export type SantaPhase = 'idle' | 'flying';
export type SantaDirection = 'ltr' | 'rtl';

/**
 * Santa en su trineo se desliza por la parte inferior de la pantalla (la franja del muñeco) de vez
 * en cuando: la primera vez a los 45–90 s y luego cada 4–7 min. A mitad de camino va más despacio
 * y dice una frase de `SANTA_PHRASES`. Nunca coincide con el muñeco (`NavidadDirector`). El cruce
 * es CSS; aquí solo se programan las fases con temporizadores que se limpian al destruir. Sin
 * puntero, z-index 12.
 */
@Component({
  selector: 'yep-navidad-santa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navidad-santa.html',
  styleUrl: './navidad-santa.scss',
  host: { 'aria-hidden': 'true' },
})
export class NavidadSanta {
  /** Tiempos cortos para revisarlo (`?navidad=demo`). */
  readonly demo = input(false);

  private readonly document = inject(DOCUMENT);
  private readonly random = inject(NAVIDAD_RANDOM);
  private readonly director = inject(NavidadDirector);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  readonly phase = signal<SantaPhase>('idle');
  readonly direction = signal<SantaDirection>('ltr');
  readonly flightMs = signal(SANTA_TIMING.flightMinMs);
  readonly bubble = signal(false);
  readonly phrase = signal('');

  constructor() {
    afterNextRender(() => this.scheduleNext(true));
    inject(DestroyRef).onDestroy(() => {
      this.clearTimers();
      this.director.release('santa');
    });
  }

  private timing(): SantaTiming {
    return this.demo() ? SANTA_DEMO_TIMING : SANTA_TIMING;
  }

  private between(min: number, max: number): number {
    return Math.round(min + (max - min) * this.random());
  }

  private scheduleNext(first: boolean): void {
    const timing = this.timing();
    const delay = first
      ? this.between(timing.firstMinMs, timing.firstMaxMs)
      : this.between(timing.intervalMinMs, timing.intervalMaxMs);
    this.later(delay, () => this.fly());
  }

  private fly(): void {
    // Con la pestaña oculta nadie lo ve: se salta este turno.
    if (this.document.hidden) {
      this.director.release('santa');
      this.scheduleNext(false);
      return;
    }
    const timing = this.timing();
    // El muñeco está caminando (o le toca a él): espera y vuelve a intentarlo.
    if (!this.director.claim('santa')) {
      this.later(timing.retryMs, () => this.fly());
      return;
    }
    const flightMs = this.between(timing.flightMinMs, timing.flightMaxMs);
    this.flightMs.set(flightMs);
    this.direction.set(this.random() < 0.5 ? 'ltr' : 'rtl');
    this.phrase.set(pickPhrase(SANTA_PHRASES, this.phrase(), this.random));
    this.phase.set('flying');

    const bubbleAt = Math.max(0, Math.round(flightMs / 2 - timing.bubbleMs / 2));
    this.later(bubbleAt, () => this.bubble.set(true));
    this.later(bubbleAt + timing.bubbleMs, () => this.bubble.set(false));
    this.later(flightMs, () => {
      this.phase.set('idle');
      this.bubble.set(false);
      this.director.release('santa');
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
