import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideChevronRight } from '@lucide/angular';
import { map } from 'rxjs';

import { ButtonLink } from '../../../../shared/ui/button/button-link';
import { Card } from '../../../../shared/ui/card/card';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { State } from '../../../../shared/ui/state/state';
import { HelpBlocks } from '../../components/help-blocks/help-blocks';
import { HelpSupportCard } from '../../components/help-support-card/help-support-card';
import { HelpService } from '../../help.service';

/** Guía del Centro de ayuda (`/help/:articleId`) con sus guías relacionadas. */
@Component({
  selector: 'app-help-article-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ButtonLink,
    Card,
    PageHeader,
    State,
    HelpBlocks,
    HelpSupportCard,
    LucideArrowLeft,
    LucideChevronRight,
  ],
  templateUrl: './help-article.page.html',
  styleUrl: '../help-center/help-center.page.scss',
})
export class HelpArticlePage {
  private readonly help = inject(HelpService);
  private readonly route = inject(ActivatedRoute);

  protected readonly standalone = this.route.snapshot.data['standalone'] === true;
  private readonly articleId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('articleId'))),
    { initialValue: this.route.snapshot.paramMap.get('articleId') },
  );

  protected readonly article = computed(() => this.help.article(this.articleId()));
  protected readonly categoryTitle = computed(() => {
    const article = this.article();
    return article ? (this.help.category(article.category)?.title ?? '') : '';
  });
  protected readonly related = computed(() => {
    const article = this.article();
    return article ? this.help.related(article) : [];
  });
}
