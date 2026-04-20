import { Routes } from '@angular/router';
import { noAuthGuard } from '../../core/auth/no-auth.guard';

export const authRoutes: Routes = [
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./register/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'register-provider',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./register-provider/register-provider.component').then(
        m => m.RegisterProviderComponent,
      ),
  },
  {
    path: 'callback',
    loadComponent: () =>
      import('./callback/oidc-callback.component').then(m => m.OidcCallbackComponent),
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
