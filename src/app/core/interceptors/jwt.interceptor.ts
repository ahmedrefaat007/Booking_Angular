import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { StorageService } from '../services/storage.service';

/**
 * jwtInterceptor — attaches Authorization: Bearer header to every outgoing request.
 *
 * Why functional interceptor:
 * Angular 18 functional interceptors work with the standalone provideHttpClient()
 * pattern and are fully tree-shakable. Class-based interceptors require a provider
 * in an NgModule, which is incompatible with the standalone architecture.
 *
 * Token source: StorageService (in-memory) — never localStorage.
 *
 * Public endpoints (no token): The interceptor checks if a token exists before
 * cloning the request. Requests made before login (e.g. POST /connect/token,
 * POST /api/patients/register) are left unmodified — the token is null at that point.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const token = storage.getAccessToken();

  if (!token) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });

  return next(authReq);
};
