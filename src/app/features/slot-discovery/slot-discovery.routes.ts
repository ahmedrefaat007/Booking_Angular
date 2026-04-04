import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const SLOT_DISCOVERY_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./provider-search/provider-search.component').then(m => m.ProviderSearchComponent),
  },
  {
    path: ':id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./provider-detail/provider-detail.component').then(m => m.ProviderDetailComponent),
  },
];
