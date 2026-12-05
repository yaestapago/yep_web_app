import { TestBed } from '@angular/core/testing';

import { HELP_ARTICLES } from './content/help-articles';
import type { HelpArticle } from './content/help.models';
import { HELP_CATALOG, type HelpCatalog, HelpService } from './help.service';

const NOTIFICADOR: HelpArticle = {
  id: 'que-es-un-notificador',
  category: 'notificadores',
  title: 'Qué es un notificador',
  summary: 'El celular o el correo que recibe los avisos de tu banco.',
  keywords: ['celular', 'telefono', 'escuchar'],
  sections: [
    {
      heading: 'Cómo funciona',
      blocks: [
        { kind: 'p', text: 'Lee las notificaciones de **Nequi** y Bancolombia.' },
        { kind: 'steps', items: ['Instala la app', 'Dale permiso de notificaciones'] },
      ],
    },
  ],
  related: ['notificador-celular', 'que-es-yep', 'que-es-un-notificador'],
};

const CELULAR: HelpArticle = {
  id: 'notificador-celular',
  category: 'notificadores',
  title: 'Notificador en el celular',
  summary: 'Instala la app en un Android.',
  keywords: ['android'],
  sections: [{ blocks: [{ kind: 'tip', text: 'Déjalo cargando en la caja.' }] }],
};

const LLAVES: HelpArticle = {
  id: 'cuentas-bancarias',
  category: 'negocio',
  title: 'Cuentas bancarias y llaves Bre-B',
  summary: 'Registra dónde te pagan.',
  keywords: ['llave', 'bre-b'],
  sections: [{ blocks: [{ kind: 'list', items: ['Número de cuenta', 'Teléfono de la llave'] }] }],
};

const CATALOG: HelpCatalog = {
  articles: {
    'que-es-un-notificador': NOTIFICADOR,
    'notificador-celular': CELULAR,
    'cuentas-bancarias': LLAVES,
  },
  categories: [
    { id: 'negocio', title: 'Tu negocio', order: 3 },
    { id: 'notificadores', title: 'Notificadores', order: 2 },
    { id: 'cuenta', title: 'Tu cuenta', order: 5 },
  ],
  tips: {
    notificador: {
      id: 'notificador',
      title: 'Notificador',
      body: 'Recibe los avisos de tu banco.',
      article: 'que-es-un-notificador',
    },
  },
};

describe('HelpService', () => {
  let service: HelpService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: HELP_CATALOG, useValue: CATALOG }] });
    service = TestBed.inject(HelpService);
  });

  describe('search', () => {
    it('ignora tildes y mayúsculas en la consulta y en el contenido', () => {
      expect(service.search('QUÉ ES').map((a) => a.id)).toEqual(['que-es-un-notificador']);
      expect(service.search('telefono').map((a) => a.id)).toContain('cuentas-bancarias');
      expect(service.search('Teléfono').map((a) => a.id)).toContain('que-es-un-notificador');
    });

    it('busca en título, resumen, palabras clave y texto de los bloques', () => {
      expect(service.search('android').map((a) => a.id)).toEqual(['notificador-celular']);
      expect(service.search('dónde te pagan').map((a) => a.id)).toEqual(['cuentas-bancarias']);
      expect(service.search('nequi').map((a) => a.id)).toEqual(['que-es-un-notificador']);
      expect(service.search('caja').map((a) => a.id)).toEqual(['notificador-celular']);
      expect(service.search('permiso').map((a) => a.id)).toEqual(['que-es-un-notificador']);
    });

    it('exige todas las palabras y ordena por relevancia (título primero)', () => {
      expect(service.search('notificador').map((a) => a.id)).toEqual([
        'que-es-un-notificador',
        'notificador-celular',
      ]);
      expect(service.search('notificador android').map((a) => a.id)).toEqual([
        'notificador-celular',
      ]);
      expect(service.search('notificador inexistente')).toEqual([]);
    });

    it('no devuelve nada con una consulta vacía', () => {
      expect(service.search('')).toEqual([]);
      expect(service.search('   ')).toEqual([]);
    });

    it('no trata los ** como texto buscable', () => {
      expect(service.search('**')).toEqual([]);
    });
  });

  it('agrupa por categoría en su orden y omite las vacías', () => {
    const groups = service.articlesByCategory();
    expect(groups.map((g) => g.category.id)).toEqual(['notificadores', 'negocio']);
    expect(groups[0].articles.map((a) => a.id)).toEqual([
      'que-es-un-notificador',
      'notificador-celular',
    ]);
  });

  it('resuelve guías y tips por ID y devuelve null si no existen', () => {
    expect(service.article('notificador-celular')).toBe(CELULAR);
    expect(service.article('no-existe')).toBeNull();
    expect(service.article('toString')).toBeNull();
    expect(service.article(null)).toBeNull();
    expect(service.tip('notificador')?.article).toBe('que-es-un-notificador');
    expect(service.tip('plan')).toBeNull();
  });

  it('relacionadas: solo las que existen y nunca la misma guía', () => {
    expect(service.related(NOTIFICADOR).map((a) => a.id)).toEqual(['notificador-celular']);
  });
});

describe('HelpService con el catálogo real', () => {
  it('tiene una guía por cada ID y todas las categorías existen', () => {
    const service = TestBed.inject(HelpService);
    const ids = Object.keys(HELP_ARTICLES);
    expect(ids.every((id) => service.article(id)?.id === id)).toBe(true);
    const grouped = service.articlesByCategory().flatMap((g) => g.articles);
    expect(grouped).toHaveLength(ids.length);
  });

  it('mantiene «escucha» como palabra de búsqueda del diagnóstico', () => {
    const service = TestBed.inject(HelpService);
    expect(service.search('escucha').map((article) => article.id)).toContain(
      'notificador-no-recibe',
    );
  });

  it('abre la guía del notificador de correo con su video', () => {
    const service = TestBed.inject(HelpService);
    expect(service.article('notificador-correo')?.sections[0].blocks[0]).toMatchObject({
      kind: 'video',
      src: '/assets/help/yep-notificador-correo.mp4',
      captions: '/assets/help/yep-notificador-correo.es.vtt',
      poster: '/assets/help/yep-notificador-correo-poster.jpg',
    });
  });
});
