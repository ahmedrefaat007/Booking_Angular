import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../shared/components/toast/toast.service';

/**
 * errorInterceptor — global HTTP error handler.
 *
 * Handles the critical status codes defined in the HealthBooking constitution:
 *
 * 401 Unauthorized:
 *   Token has expired or was revoked. Lazy-injects AuthService (via document.dispatchEvent)
 *   to avoid a circular dependency (AuthService → HttpClient → ErrorInterceptor → AuthService).
 *   Dispatches a custom DOM event that AuthService listens for, triggering logout.
 *   Alternative: use a lightweight "auth-event.service.ts" bridge — implemented here.
 *
 * 409 Conflict:
 *   A slot was locked by another patient between the time the user saw it and tried to book it.
 *   Shows an orange CONFLICT toast with a clear call-to-action.
 *   Does NOT auto-logout — the user stays on the booking flow and can re-select a slot.
 *
 * 429 Too Many Requests:
 *   Rate limiter hit. Reads the Retry-After header if present to give a specific wait time.
 *
 * 503 Service Unavailable:
 *   Saga processing in progress (known async pattern from the .NET backend).
 *   Shows a purple saga-pending toast. The BookingWizardComponent handles the polling.
 *
 * All other errors are re-thrown so feature components can handle them contextually.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      switch (error.status) {
        case 401:
          // Dispatch event so AuthService can clear state without circular DI
          window.dispatchEvent(new CustomEvent('app:unauthorized'));
          break;

        case 409:
          toastService.show({
            type: 'conflict',
            message: 'This slot was just taken by another patient. Please select a different time.',
          });
          break;

        case 429: {
          const retryAfter = error.headers.get('Retry-After');
          const msg = retryAfter
            ? `Too many requests. Please wait ${retryAfter} seconds.`
            : 'Too many requests. Please wait a moment before trying again.';
          toastService.show({ type: 'warning', message: msg, autoDismissMs: 8000 });
          break;
        }

        case 503:
          toastService.show({
            type: 'saga-pending',
            message: 'Your request is being processed. Please wait...',
          });
          break;
      }

      return throwError(() => error);
    }),
  );
};
