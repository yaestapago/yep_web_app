import { Injectable } from '@angular/core';

export type NavidadActor = 'snowman' | 'santa';

/**
 * Director de escena: el muñeco y Santa nunca salen a la vez. Cada uno pide el escenario antes de
 * aparecer (`claim`) y lo suelta al irse (`release`); si está ocupado, espera su `retryMs` y vuelve a
 * pedirlo. Para que se turnen, quien acaba de salir cede si el otro está esperando.
 */
@Injectable({ providedIn: 'root' })
export class NavidadDirector {
  private current: NavidadActor | null = null;
  private last: NavidadActor | null = null;
  private readonly waiting = new Set<NavidadActor>();

  /** Quién está en escena ahora (o `null`). */
  get onStage(): NavidadActor | null {
    return this.current;
  }

  /** Pide el escenario. `false`: está ocupado o le toca al otro; el actor queda en espera. */
  claim(actor: NavidadActor): boolean {
    if (this.current === actor) return true;
    const otherWaiting = [...this.waiting].some((other) => other !== actor);
    if (this.current !== null || (this.last === actor && otherWaiting)) {
      this.waiting.add(actor);
      return false;
    }
    this.waiting.delete(actor);
    this.current = actor;
    return true;
  }

  /** Suelta el escenario (y deja de esperar). También al destruirse el actor. */
  release(actor: NavidadActor): void {
    this.waiting.delete(actor);
    if (this.current === actor) {
      this.current = null;
      this.last = actor;
    }
  }
}
