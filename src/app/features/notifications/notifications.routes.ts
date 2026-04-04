import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const NOTIFICATION_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'history',
        pathMatch: 'full',
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./notification-history/notification-history.component').then(
            m => m.NotificationHistoryComponent
          ),
      },
      {
        path: 'preferences',
        loadComponent: () =>
          import('./notification-preferences/notification-preferences.component').then(
            m => m.NotificationPreferencesComponent
          ),
      },
    ],
  },
];
