import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, map, EMPTY } from 'rxjs';

import { StorageService } from '../services/storage.service';
import { OIDC_CONFIG } from './oidc.config';
import { TokenResponse } from './models/token-response.model';
import { LoginRequest } from './models/login-request.model';
import { RegisterRequest } from './models/register-request.model';
import { UserProfile } from './models/user-profile.model';

/**
 * AuthService — manages the full authentication lifecycle.
 *
 * Signals:
 * - #userSignal: private mutable signal; updated on login/logout
 * - isAuthenticated: public readonly computed — single source of truth for guards
 * - currentUser: public readonly computed — exposes profile to UI components
 *
 * Token flow (ROPC dev):
 *   login() → POST /connect/token → setTokens() → decode JWT → set #userSignal
 *
 * Token flow (PKCE prod stub):
 *   redirectToLogin() → IdentityServer login page → callback → exchange code
 *   This is stubbed in Phase 1 via environment.authFlow check.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly #http = inject(HttpClient);
  readonly #storage = inject(StorageService);
  readonly #router = inject(Router);

  readonly #userSignal = signal<UserProfile | null>(null);

  readonly isAuthenticated = computed(() => this.#userSignal() !== null);
  readonly currentUser = computed(() => this.#userSignal());

  constructor() {
    // Listen for the 401 event emitted by ErrorInterceptor.
    // This pattern avoids the circular DI: AuthService → HttpClient → Interceptor → AuthService.
    window.addEventListener('app:unauthorized', () => this.logout());
  }

  /**
   * Logs in via ROPC (dev) or redirects for PKCE (prod).
   * On success: stores tokens in memory, decodes user from JWT, navigates to returnUrl.
   */
  login(req: LoginRequest, returnUrl = '/dashboard'): Observable<void> {
    if (OIDC_CONFIG.authFlow === 'pkce') {
      // PKCE: redirect to IdentityServer — no password ever touches the SPA
      console.warn('PKCE flow not fully implemented in Phase 1 — use ROPC in dev');
      return EMPTY;
    }

    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: OIDC_CONFIG.clientId,
      scope: OIDC_CONFIG.scopes,
      username: req.username,
      password: req.password,
    });

    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });

    return this.#http
      .post<TokenResponse>('/connect/token', body.toString(), { headers })
      .pipe(
        tap(tokenRes => {
          this.#storage.setTokens(tokenRes.access_token, tokenRes.refresh_token);
          this.#userSignal.set(this.#decodeJwtPayload(tokenRes.access_token));
          this.#router.navigateByUrl(returnUrl);
        }),
        map(() => void 0),
      );
  }

  /**
   * Registers a new patient account then auto-logs in.
   */
  register(req: RegisterRequest): Observable<void> {
    return this.#http
      .post<void>('/api/patients/register', req)
      .pipe(
        tap(() => this.login({ username: req.email, password: req.password }).subscribe()),
        map(() => void 0),
      );
  }

  /**
   * Clears all tokens and user state; navigates to login.
   * Called by ErrorInterceptor on 401 and by the logout UI.
   */
  logout(): void {
    this.#storage.clearTokens();
    this.#userSignal.set(null);
    this.#router.navigate(['/auth/login']);
  }

  /**
   * Returns the current access token for use by JwtInterceptor.
   */
  getAccessToken(): string | null {
    return this.#storage.getAccessToken();
  }

  /**
   * Phase 1 stub — refresh is logged as a warning.
   * In Phase 4, this will exchange a refresh_token (stored in HttpOnly cookie)
   * for a new access_token without user interaction.
   */
  refreshToken(): Observable<void> {
    console.warn('AuthService.refreshToken() not implemented in Phase 1');
    return EMPTY;
  }

  /** Decodes a JWT payload (base64url) into a UserProfile. No signature verification needed — the backend validates the token. */
  #decodeJwtPayload(token: string): UserProfile {
    try {
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      return {
        sub: decoded.sub,
        email: decoded.email,
        given_name: decoded.given_name ?? decoded.name ?? '',
        family_name: decoded.family_name ?? '',
        phone_number: decoded.phone_number,
      };
    } catch {
      return { sub: '', email: '', given_name: '', family_name: '' };
    }
  }
}
