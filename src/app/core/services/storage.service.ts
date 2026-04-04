import { Injectable } from '@angular/core';

/**
 * StorageService — in-memory token store.
 *
 * SECURITY: Tokens are NEVER written to localStorage or sessionStorage.
 * They live only in this service's private class fields, which are cleared
 * on page reload (by design — user must re-authenticate).
 * This eliminates the XSS token-theft vector that localStorage introduces.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  #accessToken: string | null = null;
  #refreshToken: string | null = null;

  setTokens(accessToken: string, refreshToken?: string): void {
    this.#accessToken = accessToken;
    this.#refreshToken = refreshToken ?? null;
  }

  getAccessToken(): string | null {
    return this.#accessToken;
  }

  getRefreshToken(): string | null {
    return this.#refreshToken;
  }

  clearTokens(): void {
    this.#accessToken = null;
    this.#refreshToken = null;
  }

  hasToken(): boolean {
    return this.#accessToken !== null;
  }
}
