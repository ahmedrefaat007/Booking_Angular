import { Routes } from '@angular/router';

/**
 * Top-level lazy routes for HealthBooking.
 * Each feature is independently bundled — the user only downloads
 * the code for the page they navigate to (code splitting).
 *
 * authGuard will be applied to protected routes in week-2.
 * Feature routes are added progressively each week.
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  // ── Auth (week-2) ──────────────────────────────────────────────
  // { path: 'auth', loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes) },

  // ── Slot Discovery (week-3) ────────────────────────────────────
  // { path: 'providers', loadChildren: ... },

  // ── Booking Engine (week-4) ────────────────────────────────────
  // { path: 'booking', loadChildren: ... },

  // ── Patient Dashboard (week-5) ────────────────────────────────
  // { path: 'dashboard', loadChildren: ... },

  // ── Notifications (week-6) ────────────────────────────────────
  // { path: 'notifications', loadChildren: ... },

  { path: '**', redirectTo: 'dashboard' },
];

