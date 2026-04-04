import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./dashboard-shell/dashboard-shell.component').then(m => m.DashboardShellComponent),
    children: [
      {
        path: '',
        redirectTo: 'appointments',
        pathMatch: 'full',
      },
      {
        path: 'appointments',
        loadComponent: () =>
          import('./appointment-history/appointment-history.component').then(m => m.AppointmentHistoryComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./patient-profile/patient-profile.component').then(m => m.PatientProfileComponent),
      },
    ],
  },
];
