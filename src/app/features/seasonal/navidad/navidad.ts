import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { NavidadGarland } from './garland/navidad-garland';
import {
  NAVIDAD_CONFIG_TOKEN,
  NAVIDAD_NOW,
  NAVIDAD_PALETTE,
  isNavidadActive,
  isSnowRoute,
} from './navidad.config';
import { NavidadSanta } from './santa/navidad-santa';
import { NavidadSnow } from './snow/navidad-snow';
import { NavidadSnowman } from './snowman/navidad-snowman';

/**
 * Decoración navideña de toda la web. Se monta una sola vez en `app.html` y decide aquí qué
 * mostrar: nada fuera de fecha; nieve y guirnalda según `snowEverywhere`; el muñeco y Santa en
 * toda la app (nunca a la vez: `NavidadDirector`). Nada se pinta hasta el primer render en el
 * navegador (SSR y pruebas seguros) y con `prefers-reduced-motion: reduce` no hay nieve, ni
 * parpadeo, ni muñeco, ni Santa.
 */
@Component({
  selector: 'yep-navidad',
  imports: [NavidadSnow, NavidadGarland, NavidadSanta, NavidadSnowman],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.--navidad-red]': 'palette.red',
    '[style.--navidad-carrot]': 'palette.carrot',
    '[style.--navidad-snow]': 'palette.snow',
    '[style.--navidad-paper]': 'palette.paper',
    '[style.--navidad-skin]': 'palette.skin',
    '[style.--navidad-reindeer]': 'palette.reindeer',
  },
  template: `
    @if (ready() && active()) {
      @if (showSnow()) {
        <yep-navidad-snow />
      }
      @if (showGarland()) {
        <yep-navidad-garland [animated]="!reducedMotion()" />
      }
      <!-- Santa antes que el muñeco: en ?navidad=demo sale primero y luego se turnan. -->
      @if (showSanta()) {
        <yep-navidad-santa [demo]="demo()" />
      }
      @if (showSnowman()) {
        <yep-navidad-snowman [demo]="demo()" />
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class Navidad {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly config = inject(NAVIDAD_CONFIG_TOKEN);
  private readonly now = inject(NAVIDAD_NOW);
  private readonly router = inject(Router);

  protected readonly palette = NAVIDAD_PALETTE;

  /** Verdadero tras el primer render en el navegador. */
  readonly ready = signal(false);
  readonly reducedMotion = signal(false);
  /** `?navidad=demo`: Santa y el muñeco aparecen enseguida y se turnan (ver README). */
  readonly demo = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Se reevalúa en cada navegación: una pestaña abierta el 6 de enero se apaga al navegar. */
  readonly active = computed(() => {
    this.url();
    return isNavidadActive(this.now(), this.config);
  });
  readonly entryScreen = computed(() => isSnowRoute(this.url(), this.config));
  readonly showSnow = computed(() => this.entryScreen() && !this.reducedMotion());
  readonly showGarland = computed(() => this.entryScreen());
  readonly showSnowman = computed(() => !this.reducedMotion());
  readonly showSanta = computed(() => !this.reducedMotion());

  constructor() {
    afterNextRender(() => {
      const view = this.document.defaultView;
      const query =
        typeof view?.matchMedia === 'function'
          ? view.matchMedia('(prefers-reduced-motion: reduce)')
          : null;
      if (query) {
        this.reducedMotion.set(query.matches);
        const onChange = (event: MediaQueryListEvent) => this.reducedMotion.set(event.matches);
        query.addEventListener?.('change', onChange);
        this.destroyRef.onDestroy(() => query.removeEventListener?.('change', onChange));
      }
      const params = new URLSearchParams(view?.location?.search ?? '');
      this.demo.set(params.get('navidad') === 'demo');
      this.ready.set(true);
    });
  }
}
