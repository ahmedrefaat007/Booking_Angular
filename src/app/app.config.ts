import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';

import { routes } from './app.routes';

/**
 * appConfig — the root ApplicationConfig for the HealthBooking SPA.
 *
 * Key decisions:
 * - withComponentInputBinding(): allows route params (e.g. :id) to be received
 *   directly as @Input() on components instead of needing ActivatedRoute injection.
 * - withInterceptors([]): functional interceptors are registered here.
 *   JwtInterceptor and ErrorInterceptor will be added in Week 2.
 * - provideAnimations(): required for the toast slide-in/fade animations.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([
        // jwtInterceptor,   ← added in week-2/auth-feature
        // errorInterceptor, ← added in week-2/auth-feature
      ]),
    ),
    provideAnimations(),
  ],
};
