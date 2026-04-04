import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';
import { bookingWizardGuard } from './booking-wizard.guard';

export const BOOKING_ROUTES: Routes = [
  {
    path: 'new',
    canActivate: [authGuard, bookingWizardGuard],
    loadComponent: () =>
      import('./booking-wizard/booking-wizard.component').then(m => m.BookingWizardComponent),
  },
];
