import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';

import { startSnow } from './snow-engine';

/** Nieve en un canvas fijo a pantalla completa, sin eventos de puntero. */
@Component({
  selector: 'yep-navidad-snow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="snow" aria-hidden="true"></canvas>`,
  styles: `
    .snow {
      height: 100vh;
      height: 100dvh;
      inset: 0;
      pointer-events: none;
      position: fixed;
      width: 100vw;
      z-index: 11;
    }
  `,
})
export class NavidadSnow {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = document.defaultView;
      if (!view || typeof view.requestAnimationFrame !== 'function') return;
      const stop = startSnow(this.canvas().nativeElement, view);
      destroyRef.onDestroy(stop);
    });
  }
}
