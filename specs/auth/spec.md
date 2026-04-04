# Auth Feature — Specification

## Status: approved

## 1. Goal

Implement a complete authentication and authorization layer for HealthBooking that:
- Enables patients to register and log in securely
- Manages the full token lifecycle **in-memory only** (no localStorage)
- Uses ROPC in dev and is architecturally ready for Authorization Code + PKCE in prod
- Propagates identity to all downstream HTTP calls via a functional `JwtInterceptor`

---

## 2. User Personas

### Patient (Anonymous → Authenticated)
- Arrives at `/auth/login`, enters credentials, lands on `/dashboard`
- On token expiry, is silently refreshed or gracefully redirected to login
- Never sees a raw JWT, never has a token in browser DevTools > Application > Storage

### Developer (ROPC flow)
- Uses username/password directly against IdentityServer token endpoint
- No redirect/popup required for dev iteration speed

---

## 3. Screens & Routes

| Route | Component | Guard |
|---|---|---|
| `/auth/login` | `LoginComponent` | `noAuthGuard` (redirect if already logged in) |
| `/auth/register` | `RegisterComponent` | `noAuthGuard` |
| `/auth/callback` | `OidcCallbackComponent` | None (PKCE future) |
| `/**` (protected) | Feature routes | `authGuard` |

---

## 4. Acceptance Criteria

### AC-AUTH-01: Login (ROPC Dev)
- Given a valid username+password, when submitted, then call `POST /connect/token` with `grant_type=password`
- On success: store `access_token` + `refresh_token` in `StorageService` (memory only)
- Navigate to `/dashboard` or to the originally requested URL (`returnUrl` query param)
- Show inline server error for `invalid_grant` mapped from RFC 7807

### AC-AUTH-02: Registration
- Call `POST /api/patients/register`
- Map RFC 7807 `errors` object to individual form control errors
- On success: auto-login (call login flow), navigate to `/dashboard`

### AC-AUTH-03: Token Lifecycle
- `JwtInterceptor` clones every outgoing request and adds `Authorization: Bearer <token>`
- If `access_token` is missing (null), the interceptor does NOT add the header (public endpoints)
- `ErrorInterceptor` catches `401` responses: calls `AuthService.logout()` then navigates to `/auth/login`

### AC-AUTH-04: Silent Refresh (Future / Prod)
- Architecture must support adding `refresh_token` grant call to `AuthService.refreshToken()`
- `StorageService` exposes `getRefreshToken()` but it is not persisted to disk

### AC-AUTH-05: Logout
- Clear `StorageService` (set all tokens to null)
- Navigate to `/auth/login`
- Make `POST /connect/endsession` call if refresh token exists

### AC-AUTH-06: PKCE Readiness
- `oidc.config.ts` externalises the flow type via `environment.authFlow`
- When `authFlow === 'pkce'`: use `OidcClient` / redirect flow (stub acceptable in Phase 1)
- Guard and interceptor code must NOT be flow-specific

---

## 5. Data Models

```typescript
// token-response.model.ts
export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: 'Bearer';
  scope: string;
}

// login-request.model.ts
export interface LoginRequest {
  username: string;
  password: string;
}

// register-request.model.ts
export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}
```

---

## 6. Service API

```typescript
// auth.service.ts (interface contract)
class AuthService {
  readonly isAuthenticated: Signal<boolean>;
  readonly currentUser: Signal<UserProfile | null>;

  login(req: LoginRequest): Observable<void>;
  register(req: RegisterRequest): Observable<void>;
  logout(): void;
  refreshToken(): Observable<void>;
  getAccessToken(): string | null;
}
```

---

## 7. Forms Spec

### LoginForm (Reactive)
| Field | Validators | Server Error Key |
|---|---|---|
| `email` | `required`, `email` | `Email` |
| `password` | `required`, `minLength(8)` | `Password` |

### RegisterForm (Reactive)
| Field | Validators | Server Error Key |
|---|---|---|
| `firstName` | `required`, `maxLength(50)` | `FirstName` |
| `lastName` | `required`, `maxLength(50)` | `LastName` |
| `email` | `required`, `email` | `Email` |
| `password` | `required`, `minLength(8)`, password strength pattern | `Password` |
| `confirmPassword` | `required`, cross-field match validator | — |
| `phoneNumber` | optional, E.164 pattern | `PhoneNumber` |

---

## 8. Out of Scope (Phase 1)

- Social login (Google, Microsoft)
- MFA / 2FA
- Password reset flow (separate ticket)
- Full PKCE implementation (stub only in Phase 1)
