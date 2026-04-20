import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

/**
 * Top-level lazy routes for HealthBooking.
 * Each feature is independently bundled — the user only downloads
 * the code for the page they navigate to (code splitting).
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  // ── Auth (week-2) ──────────────────────────────────────────────
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes),
  },

  // ── Slot Discovery (week-3) ────────────────────────────────────
  {
    path: 'providers',
    loadChildren: () =>
      import('./features/slot-discovery/slot-discovery.routes').then(m => m.SLOT_DISCOVERY_ROUTES),
  },

  // ── Booking Engine (week-4) ────────────────────────────────────
  {
    path: 'booking',
    loadChildren: () =>
      import('./features/booking/booking.routes').then(m => m.BOOKING_ROUTES),
  },

  // ── Patient Dashboard (week-5) ────────────────────────────────
  {
    path: 'dashboard',
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES),
  },

  // ── Notifications (week-6) ────────────────────────────────────
  {
    path: 'notifications',
    loadChildren: () =>
      import('./features/notifications/notifications.routes').then(m => m.NOTIFICATION_ROUTES),
  },

  // ── Provider Portal ───────────────────────────────────────────
  {
    path: 'provider',
    loadChildren: () =>
      import('./features/provider/provider.routes').then(m => m.PROVIDER_ROUTES),
  },

  // ── Admin Portal ──────────────────────────────────────────────
  {
    path: 'admin',
    loadChildren: () =>
      import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES),
  },

  // ── Error pages ───────────────────────────────────────────────
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./shared/pages/forbidden/forbidden.component').then(m => m.ForbiddenComponent),
  },
  {
    path: 'error',
    loadComponent: () =>
      import('./shared/pages/server-error/server-error.component').then(
        m => m.ServerErrorComponent,
      ),
  },

  // 404 catch-all
  {
    path: '**',
    loadComponent: () =>
      import('./shared/pages/not-found/not-found.component').then(m => m.NotFoundComponent),
  },
];

