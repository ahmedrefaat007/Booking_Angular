import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';

import { routes } from './app.routes';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

/**
 * appConfig — the root ApplicationConfig for the HealthBooking SPA.
 *
 * Key decisions:
 * - withComponentInputBinding(): allows route params (e.g. :id) to be received
 *   directly as @Input() on components instead of needing ActivatedRoute injection.
 * - withInterceptors([]): functional interceptors are registered here.
 *   Order matters: jwtInterceptor runs first (attaches token), then errorInterceptor
 *   (handles response errors). This is the correct pipeline order.
 * - provideAnimations(): required for the toast slide-in/fade animations.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([jwtInterceptor, errorInterceptor]),
    ),
    provideAnimations(),
  ],
};
