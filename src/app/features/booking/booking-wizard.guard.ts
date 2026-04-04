import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { BookingSessionStore } from './booking-session.store';

/**
 * Prevents navigating to /booking/new without a valid slotId in query params.
 * Handles the edge case where a user deep-links or refreshes the booking wizard.
 */
export const bookingWizardGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const slotId    = route.queryParamMap.get('slotId');
  const providerId = route.queryParamMap.get('providerId');

  if (!slotId || !providerId) {
    return router.createUrlTree(['/providers']);
  }
  return true;
};
