import { Injectable, InjectionToken, inject } from '@angular/core';

import { HELP_ARTICLES, HELP_CATEGORIES } from './content/help-articles';
import { HELP_TIPS } from './content/help-tips';
import type {
  HelpArticle,
  HelpArticleId,
  HelpBlock,
  HelpCategory,
  HelpTip,
  HelpTipId,
} from './content/help.models';
import { helpPlainText, normalizeHelpText } from '../../shared/utils/help-text';

export interface HelpCategoryGroup {
  category: HelpCategory;
  articles: HelpArticle[];
}

/** Catálogo que usa el servicio. Por defecto el de `content/`; las pruebas pasan uno propio. */
export interface HelpCatalog {
  articles: Partial<Record<HelpArticleId, HelpArticle>>;
  categories: HelpCategory[];
  tips: Partial<Record<HelpTipId, HelpTip>>;
}

export const HELP_CATALOG = new InjectionToken<HelpCatalog>('HELP_CATALOG', {
  providedIn: 'root',
  factory: () => ({ articles: HELP_ARTICLES, categories: HELP_CATEGORIES, tips: HELP_TIPS }),
});

/** Texto de un artículo ya normalizado por campo, para buscar sin recalcular. */
interface SearchIndexEntry {
  article: HelpArticle;
  title: string;
  keywords: string;
  summary: string;
  body: string;
}

/** Pesos por campo: un acierto en el título pesa más que uno en el cuerpo. */
const WEIGHTS = { title: 8, keywords: 5, summary: 3, body: 1 } as const;

function blockText(block: HelpBlock): string {
  switch (block.kind) {
    case 'p':
    case 'tip':
    case 'warning':
      return block.text;
    case 'steps':
    case 'list':
      return block.items.join(' ');
    case 'video':
    case 'android-request':
      return '';
  }
}

/**
 * Catálogo de ayuda (Centro de ayuda e íconos (i)). Todo es estático: vive en
 * `content/` y no llama al API, así que funciona aunque el backend no responda.
 */
@Injectable({ providedIn: 'root' })
export class HelpService {
  private readonly catalog = inject(HELP_CATALOG);
  private readonly articles = Object.values(this.catalog.articles).filter(
    (article): article is HelpArticle => !!article,
  );
  private readonly categories = [...this.catalog.categories].sort((a, b) => a.order - b.order);
  private readonly categoryOrder = new Map(this.categories.map((c) => [c.id, c.order]));
  private readonly index: SearchIndexEntry[] = this.articles.map((article) => ({
    article,
    title: normalizeHelpText(helpPlainText(article.title)),
    keywords: normalizeHelpText(article.keywords.join(' ')),
    summary: normalizeHelpText(helpPlainText(article.summary)),
    body: normalizeHelpText(
      helpPlainText(
        article.sections
          .flatMap((section) => [section.heading ?? '', ...section.blocks.map(blockText)])
          .join(' '),
      ),
    ),
  }));

  tip(id: HelpTipId): HelpTip | null {
    return this.catalog.tips[id] ?? null;
  }

  /** Acepta cualquier texto (p. ej. el parámetro de la ruta) y devuelve `null` si no existe. */
  article(id: string | null | undefined): HelpArticle | null {
    if (!id || !Object.hasOwn(this.catalog.articles, id)) {
      return null;
    }
    return this.catalog.articles[id as HelpArticleId] ?? null;
  }

  category(id: string): HelpCategory | null {
    return this.categories.find((category) => category.id === id) ?? null;
  }

  /** Categorías en su orden, cada una con sus guías (las vacías se omiten). */
  articlesByCategory(): HelpCategoryGroup[] {
    return this.categories
      .map((category) => ({
        category,
        articles: this.articles.filter((article) => article.category === category.id),
      }))
      .filter((group) => group.articles.length > 0);
  }

  /** Guías relacionadas que existen (ignora IDs que no estén en el catálogo). */
  related(article: HelpArticle): HelpArticle[] {
    return (article.related ?? [])
      .filter((id) => id !== article.id)
      .map((id) => this.article(id))
      .filter((related): related is HelpArticle => related !== null);
  }

  /**
   * Busca en título, resumen, palabras clave y texto, sin importar tildes ni mayúsculas.
   * Cada palabra de la consulta debe aparecer en algún campo; ordena por relevancia.
   */
  search(query: string): HelpArticle[] {
    const terms = normalizeHelpText(query).split(' ').filter(Boolean);
    if (terms.length === 0) {
      return [];
    }

    const scored: { article: HelpArticle; score: number }[] = [];
    for (const entry of this.index) {
      let score = 0;
      let matchesAll = true;
      for (const term of terms) {
        const termScore =
          (entry.title.includes(term) ? WEIGHTS.title : 0) +
          (entry.keywords.includes(term) ? WEIGHTS.keywords : 0) +
          (entry.summary.includes(term) ? WEIGHTS.summary : 0) +
          (entry.body.includes(term) ? WEIGHTS.body : 0);
        if (termScore === 0) {
          matchesAll = false;
          break;
        }
        score += termScore;
      }
      if (matchesAll) {
        scored.push({ article: entry.article, score });
      }
    }

    return scored
      .sort(
        (a, b) =>
          b.score - a.score ||
          (this.categoryOrder.get(a.article.category) ?? 0) -
            (this.categoryOrder.get(b.article.category) ?? 0),
      )
      .map((result) => result.article);
  }
}
