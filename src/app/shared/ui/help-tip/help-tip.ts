import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input as defineInput,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideInfo, LucideX } from '@lucide/angular';

import { HELP_TIPS } from '../../../features/help/content/help-tips';
import type { HelpTip as HelpTipContent, HelpTipId } from '../../../features/help/content/help.models';
import { helpPlainText, helpTextParts } from '../../utils/help-text';

let nextHelpTipId = 0;

/** Margen mínimo entre el popover y el borde de la ventana. */
const VIEWPORT_MARGIN = 8;
/** Separación entre el ícono y el popover. */
const TRIGGER_GAP = 6;

/**
 * Ícono (i) de ayuda contextual: abre un popover con el texto corto del catálogo de ayuda y,
 * si el tip tiene guía, el enlace "Ver guía completa" al Centro de ayuda.
 *
 * ```html
 * <yep-help-tip id="notificador" />
 * ```
 *
 * - Lee el catálogo estático (`features/help/content/help-tips.ts`) directamente: es una constante
 *   tipada, no un servicio ni una llamada al API, así que la pantalla solo pasa el ID. Con `tip`
 *   se puede pasar un tip ya resuelto (gana sobre `id`).
 * - Se abre con clic o toque (no depende de hover) y con Enter/Espacio. Se cierra con Esc (devuelve
 *   el foco al ícono), clic fuera, el botón Cerrar o al sacar el foco del popover.
 * - Popover `role="dialog"` no modal, nombrado por su título; al abrir recibe el foco para que el
 *   lector de pantalla lo lea. `position: fixed` y recolocado para no salirse de la ventana ni
 *   quedar recortado por tablas, tarjetas o modales.
 * - El ícono es el `info` de Lucide (línea de 2 px en cuadrícula de 24, como pide el sistema de
 *   diseño), a 16 px, con objetivo táctil de 40 px.
 * - El atributo `id` se consume como input y no queda en el DOM (no choca con otros `id`).
 */
@Component({
  selector: 'yep-help-tip',
  imports: [RouterLink, LucideInfo, LucideX, LucideArrowRight],
  host: {
    class: 'yep-help-tip',
    '[class.yep-help-tip--open]': 'open()',
    '[attr.id]': 'null',
    '(document:click)': 'onDocumentClick($event)',
    '(window:resize)': 'reposition()',
  },
  templateUrl: './help-tip.html',
  styleUrl: './help-tip.scss',
})
export class HelpTip {
  /** ID del tip en el catálogo de ayuda. */
  readonly id = defineInput<HelpTipId | null>(null);
  /** Tip ya resuelto; si viene, se usa en lugar de buscar `id`. */
  readonly tip = defineInput<HelpTipContent | null>(null);

  protected readonly open = signal(false);
  protected readonly panelId = `yep-help-tip-panel-${nextHelpTipId}`;
  protected readonly titleId = `yep-help-tip-title-${nextHelpTipId++}`;

  protected readonly resolved = computed<HelpTipContent | null>(() => {
    const explicit = this.tip();
    if (explicit) {
      return explicit;
    }
    const id = this.id();
    return id ? (HELP_TIPS[id] ?? null) : null;
  });
  protected readonly title = computed(() => helpPlainText(this.resolved()?.title ?? ''));
  protected readonly bodyParts = computed(() => helpTextParts(this.resolved()?.body ?? ''));
  protected readonly ariaLabel = computed(() => `Más información: ${this.title()}`);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  private readonly onScroll = (event: Event) => {
    const panel = this.panel()?.nativeElement;
    if (panel && event.target instanceof Node && panel.contains(event.target)) {
      return;
    }
    this.reposition();
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.removeScrollListener());
  }

  get isOpen(): boolean {
    return this.open();
  }

  show(): void {
    if (this.open() || !this.resolved()) {
      return;
    }
    this.open.set(true);
    window.addEventListener('scroll', this.onScroll, true);
    afterNextRender(
      () => {
        this.reposition();
        this.panel()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  /** Cierra el popover; con `restoreFocus` devuelve el foco al ícono. */
  hide(restoreFocus = false): void {
    if (this.open()) {
      this.open.set(false);
      this.removeScrollListener();
    }
    if (restoreFocus) {
      this.trigger()?.nativeElement.focus();
    }
  }

  protected toggle(event: MouseEvent): void {
    // Dentro de filas o tarjetas clicables, el (i) no debe disparar la acción del contenedor.
    event.stopPropagation();
    if (this.open()) {
      this.hide(true);
    } else {
      this.show();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.open()) {
      // Que un modal contenedor no se cierre también.
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (this.open() && next instanceof Node && !this.host.contains(next)) {
      this.hide(false);
    }
  }

  protected onPanelClick(event: MouseEvent): void {
    event.stopPropagation();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.contains(event.target as Node)) {
      this.hide(false);
    }
  }

  /** Coloca el popover bajo el ícono (o encima si no cabe) sin salirse de la ventana. */
  protected reposition(): void {
    const panel = this.panel()?.nativeElement;
    const trigger = this.trigger()?.nativeElement;
    if (!this.open() || !panel || !trigger) {
      return;
    }
    const anchor = trigger.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;

    let left = anchor.left + anchor.width / 2 - width / 2;
    left = Math.min(left, viewportWidth - width - VIEWPORT_MARGIN);
    left = Math.max(left, VIEWPORT_MARGIN);

    let top = anchor.bottom + TRIGGER_GAP;
    const above = anchor.top - TRIGGER_GAP - height;
    if (top + height > viewportHeight - VIEWPORT_MARGIN && above >= VIEWPORT_MARGIN) {
      top = above;
    }

    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  private removeScrollListener(): void {
    window.removeEventListener('scroll', this.onScroll, true);
  }
}
