/**
 * Contrato del catálogo de ayuda de YEP (autodocumentación).
 *
 * Fuente única de verdad para:
 *  - Los íconos (i) de la interfaz (`HelpTipId` → texto corto + guía relacionada).
 *  - El Centro de ayuda (`HelpArticleId` → guía completa).
 *
 * Los textos viven en `help-articles.ts` y `help-tips.ts`. La UI solo referencia IDs.
 * Para agregar un ID nuevo: agrégalo aquí y su contenido en el archivo correspondiente
 * (el tipado obliga a que no falte ninguno).
 */

export type HelpArticleId =
  // Empezar
  | 'que-es-yep'
  | 'como-funciona'
  | 'primeros-pasos'
  // Notificadores
  | 'que-es-un-notificador'
  | 'notificador-celular'
  | 'notificador-correo'
  | 'correo-gmail'
  | 'correo-outlook'
  | 'notificador-no-recibe'
  // Negocio
  | 'cuentas-bancarias'
  | 'sedes'
  | 'empleados-y-roles'
  | 'horarios'
  | 'avisos-whatsapp'
  // Día a día
  | 'panel-de-control'
  | 'validar-pago'
  | 'conciliacion'
  | 'reportes'
  // Cuenta
  | 'suscripcion'
  | 'cuentas-de-cobro';

export type HelpCategoryId = 'empezar' | 'notificadores' | 'negocio' | 'dia-a-dia' | 'cuenta';

export type HelpTipId =
  // Notificadores
  | 'notificador'
  | 'notificador-tipo'
  | 'notificador-estado'
  | 'notificador-ultima-senal'
  | 'notificador-correo-alias'
  | 'notificador-correo-filtro'
  | 'notificador-pin-soporte'
  | 'notificador-diagnostico'
  | 'cuenta-directa'
  // Cuentas bancarias
  | 'cuenta-bancaria'
  | 'llave-breb'
  | 'cuenta-sedes'
  // Negocio
  | 'sede'
  | 'empleado-rol'
  | 'empleado-apartados'
  | 'empleado-cuentas-visibles'
  | 'codigo-invitacion'
  | 'horario'
  | 'aviso-whatsapp'
  | 'nit-negocio'
  // Día a día
  | 'panel-estados'
  | 'panel-en-vivo'
  | 'reporte-sede'
  | 'evento-banco'
  | 'comprobante'
  | 'evento-sin-comprobante'
  | 'comprobante-sin-respaldo'
  | 'duplicado'
  | 'validar-pago'
  // Cuenta
  | 'plan'
  | 'titular-de-cobro'
  | 'cuenta-de-cobro';

/** Texto plano con `**negrita**` y enlaces `[texto](/help/id-de-la-guía)`. */
export type HelpBlock =
  | { kind: 'p'; text: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'tip'; text: string }
  | { kind: 'warning'; text: string }
  | {
      kind: 'video';
      src: string;
      captions?: string;
      poster?: string;
      title?: string;
      waitForMedia?: boolean;
    }
  | { kind: 'android-request' };

export interface HelpSection {
  heading?: string;
  blocks: HelpBlock[];
}

export interface HelpArticle {
  id: HelpArticleId;
  category: HelpCategoryId;
  title: string;
  /** Una frase. Se muestra en el listado del Centro de ayuda y en búsquedas. */
  summary: string;
  /** Palabras que un comerciante buscaría (sin tildes no hace falta: la búsqueda normaliza). */
  keywords: string[];
  sections: HelpSection[];
  related?: HelpArticleId[];
}

export interface HelpTip {
  id: HelpTipId;
  /** Título corto del popover. */
  title: string;
  /** 1–3 frases. Qué es y para qué sirve, en el lenguaje del comerciante. */
  body: string;
  /** Guía para "Ver guía completa". */
  article?: HelpArticleId;
}

export interface HelpCategory {
  id: HelpCategoryId;
  title: string;
  order: number;
}
