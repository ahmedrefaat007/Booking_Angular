import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const PROVIDER_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./provider-shell/provider-shell.component').then(m => m.ProviderShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./provider-dashboard/provider-dashboard.component').then(
            m => m.ProviderDashboardComponent,
          ),
      },
      {
        path: 'appointments',
        loadComponent: () =>
          import('./provider-appointments/provider-appointments.component').then(
            m => m.ProviderAppointmentsComponent,
          ),
      },
      {
        path: 'availability',
        loadComponent: () =>
          import('./provider-availability/provider-availability.component').then(
            m => m.ProviderAvailabilityComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./provider-profile/provider-profile.component').then(
            m => m.ProviderProfileComponent,
          ),
      },
    ],
  },
];
