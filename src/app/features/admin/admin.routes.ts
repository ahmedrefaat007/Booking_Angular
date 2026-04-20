import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./admin-shell/admin-shell.component').then(m => m.AdminShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./admin-dashboard/admin-dashboard.component').then(
            m => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'patients',
        loadComponent: () =>
          import('./admin-patients/admin-patients.component').then(
            m => m.AdminPatientsComponent,
          ),
      },
      {
        path: 'providers',
        loadComponent: () =>
          import('./admin-providers/admin-providers.component').then(
            m => m.AdminProvidersComponent,
          ),
      },
      {
        path: 'appointments',
        loadComponent: () =>
          import('./admin-appointments/admin-appointments.component').then(
            m => m.AdminAppointmentsComponent,
          ),
      },
    ],
  },
];
