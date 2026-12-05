import { inject } from '@angular/core';
import { CanMatchFn, RedirectFunction, Router, Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { businessManagementGuard } from './core/guards/business-management.guard';
import { businessGuard } from './core/guards/business.guard';
import { businessContextGuard } from './core/guards/business-context.guard';
import { businessSectionGuard } from './core/guards/business-section.guard';
import { billingBlockedGuard } from './core/guards/billing-blocked.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { opsGuard } from './core/guards/ops.guard';
import { subscriptionGuard } from './core/guards/subscription.guard';
import { invoicesGuard } from './core/guards/invoices.guard';
import { Shell } from './core/layout/shell/shell';
import { AuthSessionService } from './core/services/auth-session.service';

/**
 * `/dashboard` ahora es solo un alias compatible: redirige al Panel de control
 * del negocio activo (`/businesses/:businessId/dashboard`). Si no hay negocio
 * activo, lleva al listado de negocios.
 */
function redirectToActiveBusinessDashboard(): string {
  const session = inject(AuthSessionService);
  const businessId = session.activeBusinessAccountId();
  return businessId ? `/businesses/${businessId}/dashboard` : '/businesses';
}

/** Rutas del Centro de ayuda; se montan con y sin shell (ver `helpWithoutBusinessMatch`). */
function helpRoutes(standalone = false): Routes {
  return [
    {
      path: '',
      pathMatch: 'full',
      data: { standalone },
      loadComponent: () =>
        import('./features/help/pages/help-center/help-center.page').then((m) => m.HelpCenterPage),
    },
    {
      path: ':articleId',
      data: { standalone },
      loadComponent: () =>
        import('./features/help/pages/help-article/help-article.page').then(
          (m) => m.HelpArticlePage,
        ),
    },
  ];
}

/** `/ayuda` y `/ayuda/:articleId` → `/help…`. */
function helpAliasRoutes(): Routes {
  const redirectToHelp: RedirectFunction = ({ params, queryParams, fragment }) =>
    inject(Router).createUrlTree(params['articleId'] ? ['/help', params['articleId']] : ['/help'], {
      queryParams,
      fragment: fragment ?? undefined,
    });
  return [
    { path: '', pathMatch: 'full', redirectTo: redirectToHelp },
    { path: ':articleId', redirectTo: redirectToHelp },
  ];
}

/**
 * El Centro de ayuda es público. Sin sesión (p. ej. un enlace desde YEP Notifyer) o con sesión
 * pero sin negocio activo (onboarding) se muestra sin shell. Equipo interno y clientes con
 * negocio usan la versión con shell.
 */
const helpWithoutBusinessMatch: CanMatchFn = () => {
  const session = inject(AuthSessionService);
  if (!session.isAuthenticated()) return true;
  return !session.isInternalOpsUser() && !session.ensureActiveBusiness();
};

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'businesses',
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/pages/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/pages/reset-password/reset-password.page').then(
        (m) => m.ResetPasswordPage,
      ),
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/business/pages/onboarding/onboarding.page').then((m) => m.OnboardingPage),
  },
  // Centro de ayuda sin shell, solo para quien ya inició sesión pero aún no tiene negocio
  // (onboarding): el shell exige negocio activo y lo devolvería al onboarding. Para todos los
  // demás `canMatch` falla y `/help` cae en la versión con shell de más abajo.
  {
    path: 'help',
    canMatch: [helpWithoutBusinessMatch],
    children: helpRoutes(true),
  },
  // Alias en español del Centro de ayuda, para todos (luego `/help` elige con o sin shell).
  { path: 'ayuda', children: helpAliasRoutes() },
  {
    path: '',
    component: Shell,
    canActivate: [businessGuard],
    children: [
      // Centro de ayuda (`/ayuda` redirige aquí desde arriba).
      { path: 'help', children: helpRoutes() },
      {
        path: '__ops/notifier-rules',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/banks/pages/bank-admin/bank-admin.page').then((m) => m.BankAdminPage),
      },
      {
        // Banco de comprobantes por banco emisor (backend/docs/whatsapp-validacion/plan.md, T13).
        path: '__ops/receipt-bank',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/receipt-bank/pages/receipt-bank-admin/receipt-bank-admin.page').then(
            (m) => m.ReceiptBankAdminPage,
          ),
      },
      {
        // Conversaciones de Zaira: alertas, transcripciones y gasto del mes.
        path: '__ops/assistant',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/assistant-admin/pages/assistant-admin/assistant-admin.page').then(
            (m) => m.AssistantAdminPage,
          ),
      },
      {
        // Anuncios y versiones de las apps (docs/anuncios-y-avisos.md en local-dev-env).
        path: '__ops/announcements',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/announcements/pages/announcements-admin/announcements-admin.page').then(
            (m) => m.AnnouncementsAdminPage,
          ),
      },
      {
        path: '__ops/announcements/new',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/announcements/pages/announcement-editor/announcement-editor.page').then(
            (m) => m.AnnouncementEditorPage,
          ),
      },
      {
        path: '__ops/announcements/:id/edit',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/announcements/pages/announcement-editor/announcement-editor.page').then(
            (m) => m.AnnouncementEditorPage,
          ),
      },
      {
        path: '__ops/announcements/:id',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/announcements/pages/announcement-detail/announcement-detail.page').then(
            (m) => m.AnnouncementDetailPage,
          ),
      },
      {
        path: '__ops/subscriptions/change-requests',
        canActivate: [opsGuard],
        loadComponent: () =>
          import('./features/admin-billing/pages/plan-change-requests-admin/plan-change-requests-admin.page').then(
            (m) => m.PlanChangeRequestsAdminPage,
          ),
      },
      {
        path: '__ops/subscriptions/invoices',
        canActivate: [opsGuard],
        loadComponent: () =>
          import('./features/admin-billing/pages/invoices-admin/invoices-admin.page').then(
            (m) => m.InvoicesAdminPage,
          ),
      },
      {
        path: '__ops/billing',
        canActivate: [opsGuard],
        loadComponent: () =>
          import('./features/admin-billing/pages/billing-customers-admin/billing-customers-admin.page').then(
            (m) => m.BillingCustomersAdminPage,
          ),
      },
      {
        path: '__ops/support',
        canActivate: [opsGuard],
        loadComponent: () =>
          import('./features/support/pages/support-ops/support-ops.page').then(
            (m) => m.SupportOpsPage,
          ),
      },
      {
        path: 'home',
        loadComponent: () => import('./features/home/pages/home/home.page').then((m) => m.HomePage),
      },
      {
        // Compatibilidad: redirige al Panel de control del negocio activo.
        path: 'dashboard',
        redirectTo: redirectToActiveBusinessDashboard,
      },
      {
        path: 'businesses',
        canActivate: [businessManagementGuard],
        loadComponent: () =>
          import('./features/business/pages/business-list/business-list.page').then(
            (m) => m.BusinessListPage,
          ),
      },
      {
        path: 'businesses/:businessId',
        canActivate: [businessContextGuard],
        loadComponent: () =>
          import('./features/business/pages/business-shell/business-shell.page').then(
            (m) => m.BusinessShellPage,
          ),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'business-data' },
          { path: 'overview', pathMatch: 'full', redirectTo: 'business-data' },
          {
            path: 'dashboard',
            // `immersive`: el panel ocupa el viewport completo, así que la
            // cabecera del negocio se compacta (ver BusinessShellPage).
            data: { immersive: true, section: 'dashboard' },
            canActivate: [businessSectionGuard, billingBlockedGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-dashboard.section').then(
                (m) => m.BusinessDashboardSection,
              ),
          },
          {
            // Negocio bloqueado por cobro (prueba terminada / cuenta de cobro
            // vencida). Las secciones con datos de pagos llevan
            // `billingBlockedGuard` y el interceptor de 402 redirige aquí.
            path: 'blocked',
            loadComponent: () =>
              import('./features/business/pages/sections/business-blocked.section').then(
                (m) => m.BusinessBlockedSection,
              ),
          },
          {
            path: 'no-access',
            loadComponent: () =>
              import('./features/business/pages/sections/business-no-access.section').then(
                (m) => m.BusinessNoAccessSection,
              ),
          },
          {
            path: 'notifiers',
            data: { section: 'notifiers' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-notifiers.section').then(
                (m) => m.BusinessNotifiersSection,
              ),
          },
          {
            path: 'accounts',
            data: { section: 'accounts' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-accounts.section').then(
                (m) => m.BusinessAccountsSection,
              ),
          },
          {
            path: 'requests',
            data: { section: 'requests' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-requests.section').then(
                (m) => m.BusinessRequestsSection,
              ),
          },
          {
            path: 'locations',
            data: { section: 'locations' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-locations.section').then(
                (m) => m.BusinessLocationsSection,
              ),
          },
          {
            path: 'employees',
            data: { section: 'employees' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-employees.section').then(
                (m) => m.BusinessEmployeesSection,
              ),
          },
          {
            path: 'schedules',
            data: { section: 'schedules' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-schedules.section').then(
                (m) => m.BusinessSchedulesSection,
              ),
          },
          {
            path: 'reports',
            data: { section: 'reports' },
            canActivate: [businessSectionGuard, billingBlockedGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-reports.section').then(
                (m) => m.BusinessReportsSection,
              ),
          },
          {
            path: 'insights',
            data: { section: 'insights' },
            canActivate: [businessSectionGuard, billingBlockedGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-insights.section').then(
                (m) => m.BusinessInsightsSection,
              ),
          },
          {
            path: 'business-data',
            data: { section: 'business-data' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-data.section').then(
                (m) => m.BusinessDataSection,
              ),
          },
          {
            path: 'notification-routing',
            data: { section: 'notification-routing' },
            canActivate: [businessSectionGuard],
            loadComponent: () =>
              import('./features/business/pages/sections/business-notification-routing.section').then(
                (m) => m.BusinessNotificationRoutingSection,
              ),
          },
          // Compatibilidad: la antigua vista combinada de "Configuración" ahora
          // se divide en "Datos del negocio" y "Sedes".
          { path: 'settings', pathMatch: 'full', redirectTo: 'business-data' },
        ],
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/pages/settings/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'subscription',
        canActivate: [subscriptionGuard],
        loadComponent: () =>
          import('./features/subscription/pages/subscription/subscription.page').then(
            (m) => m.SubscriptionPage,
          ),
      },
      {
        path: 'invoices',
        canActivate: [invoicesGuard],
        loadComponent: () =>
          import('./features/invoices/pages/invoices/invoices.page').then((m) => m.InvoicesPage),
      },

      // Redirects de rutas en español (compatibilidad con enlaces previos).
      { path: 'negocios', pathMatch: 'full', redirectTo: 'businesses' },
      {
        path: 'negocios/:businessId',
        redirectTo: (route) => `/businesses/${route.params['businessId']}/business-data`,
      },
      { path: 'configuracion', pathMatch: 'full', redirectTo: 'settings' },
      { path: 'suscripcion', pathMatch: 'full', redirectTo: 'subscription' },
    ],
  },
  {
    path: '**',
    redirectTo: 'businesses',
  },
];
