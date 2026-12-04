import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideChevronRight } from '@lucide/angular';

import { Card } from '../../../../shared/ui/card/card';
import { Input } from '../../../../shared/ui/input/input';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { State } from '../../../../shared/ui/state/state';
import { HelpSupportCard } from '../../components/help-support-card/help-support-card';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { HelpService } from '../../help.service';

/**
 * Centro de ayuda (`/help`, alias `/ayuda`): guías por categoría y buscador sin tildes.
 * `?q=` precarga la búsqueda. Con `data.standalone` se pinta fuera del shell (clientes que aún
 * no tienen negocio, desde el onboarding).
 */
@Component({
  selector: 'app-help-center-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    Card,
    Input,
    PageHeader,
    State,
    HelpSupportCard,
    LucideArrowLeft,
    LucideChevronRight,
  ],
  templateUrl: './help-center.page.html',
  styleUrl: './help-center.page.scss',
})
export class HelpCenterPage {
  private readonly help = inject(HelpService);
  private readonly route = inject(ActivatedRoute);

  protected readonly standalone = this.route.snapshot.data['standalone'] === true;
  /** Sin sesión (enlace desde YEP Notifyer o compartido) el regreso es al login. */
  protected readonly signedIn = inject(AuthSessionService).isAuthenticated();
  protected readonly groups = this.help.articlesByCategory();
  protected readonly query = signal<string>(this.route.snapshot.queryParamMap.get('q') ?? '');
  protected readonly searching = computed(() => this.query().trim().length > 0);
  protected readonly results = computed(() => this.help.search(this.query()));

  protected categoryTitle(id: string): string {
    return this.help.category(id)?.title ?? '';
  }
}
