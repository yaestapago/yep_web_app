import type { HelpArticle, HelpArticleId, HelpCategory } from './help.models';

// BORRADOR: contenido provisional. Lo reemplaza el worker de contenido.
export const HELP_CATEGORIES: HelpCategory[] = [
  { id: 'empezar', title: 'Empezar', order: 1 },
  { id: 'notificadores', title: 'Notificadores', order: 2 },
  { id: 'negocio', title: 'Tu negocio', order: 3 },
  { id: 'dia-a-dia', title: 'Día a día', order: 4 },
  { id: 'cuenta', title: 'Tu cuenta', order: 5 },
];

export const HELP_ARTICLES: Record<HelpArticleId, HelpArticle> = {
  'que-es-yep': { id: 'que-es-yep', category: 'empezar', title: 'TODO que-es-yep', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'como-funciona': { id: 'como-funciona', category: 'empezar', title: 'TODO como-funciona', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'primeros-pasos': { id: 'primeros-pasos', category: 'empezar', title: 'TODO primeros-pasos', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'que-es-un-notificador': { id: 'que-es-un-notificador', category: 'empezar', title: 'TODO que-es-un-notificador', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'notificador-celular': { id: 'notificador-celular', category: 'empezar', title: 'TODO notificador-celular', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'notificador-escritorio': { id: 'notificador-escritorio', category: 'empezar', title: 'TODO notificador-escritorio', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'notificador-correo': { id: 'notificador-correo', category: 'empezar', title: 'TODO notificador-correo', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'correo-gmail': { id: 'correo-gmail', category: 'empezar', title: 'TODO correo-gmail', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'correo-outlook': { id: 'correo-outlook', category: 'empezar', title: 'TODO correo-outlook', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'notificador-no-recibe': { id: 'notificador-no-recibe', category: 'empezar', title: 'TODO notificador-no-recibe', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'cuentas-bancarias': { id: 'cuentas-bancarias', category: 'empezar', title: 'TODO cuentas-bancarias', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'sedes': { id: 'sedes', category: 'empezar', title: 'TODO sedes', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'empleados-y-roles': { id: 'empleados-y-roles', category: 'empezar', title: 'TODO empleados-y-roles', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'horarios': { id: 'horarios', category: 'empezar', title: 'TODO horarios', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'avisos-whatsapp': { id: 'avisos-whatsapp', category: 'empezar', title: 'TODO avisos-whatsapp', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'panel-de-control': { id: 'panel-de-control', category: 'empezar', title: 'TODO panel-de-control', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'validar-pago': { id: 'validar-pago', category: 'empezar', title: 'TODO validar-pago', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'conciliacion': { id: 'conciliacion', category: 'empezar', title: 'TODO conciliacion', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'reportes': { id: 'reportes', category: 'empezar', title: 'TODO reportes', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'suscripcion': { id: 'suscripcion', category: 'empezar', title: 'TODO suscripcion', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
  'cuentas-de-cobro': { id: 'cuentas-de-cobro', category: 'empezar', title: 'TODO cuentas-de-cobro', summary: 'TODO', keywords: [], sections: [{ blocks: [{ kind: 'p', text: 'TODO' }] }] },
};
