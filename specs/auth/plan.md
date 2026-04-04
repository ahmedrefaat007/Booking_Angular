# Auth Feature — Implementation Plan

## Status: approved

## Stack & Constraints

- Angular 18+, standalone components, `inject()` only
- `provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor]))` in `app.config.ts`
- Duende IdentityServer ROPC via `POST /connect/token` (proxied)
- TypeScript strict mode, no `any`

---

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Token storage | `StorageService` (plain class fields) | Eliminates XSS token leakage via localStorage |
| Interceptors | Functional (`HttpInterceptorFn`) | Works with standalone, tree-shakable |
| State | `signal<UserProfile \| null>(null)` in `AuthService` | No external lib needed |
| Forms | `ReactiveFormsModule` | Server error mapping, complex validators |
| PKCE stub | `environment.authFlow` switch | Allows Phase 1 ROPC without refactor |

---

## File Map

```
src/app/core/
├── auth/
│   ├── auth.service.ts              # Login, register, logout, token lifecycle
│   ├── auth.guard.ts                # Functional guard: redirects to /auth/login
│   ├── no-auth.guard.ts             # Functional guard: redirects if logged in
│   ├── oidc.config.ts               # OIDC constants + PKCE stub
│   └── models/
│       ├── token-response.model.ts
│       ├── login-request.model.ts
│       ├── register-request.model.ts
│       └── user-profile.model.ts
├── services/
│   └── storage.service.ts           # In-memory: accessToken, refreshToken
└── interceptors/
    ├── jwt.interceptor.ts           # Attach Bearer header
    └── error.interceptor.ts         # Handle 401 → logout, 409/429/503 → toast

src/app/features/auth/
├── auth.routes.ts                   # Lazy routes: /auth/login, /auth/register
├── login/
│   ├── login.component.ts
│   └── login.component.html
├── register/
│   ├── register.component.ts
│   └── register.component.html
└── callback/
    └── oidc-callback.component.ts   # PKCE stub — Phase 1 just shows spinner
```

---

## Implementation Steps

### Step 1: Core services

**`storage.service.ts`**
```typescript
@Injectable({ providedIn: 'root' })
export class StorageService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  setTokens(access: string, refresh?: string): void {
    this.accessToken = access;
    this.refreshToken = refresh ?? null;
  }
  getAccessToken = (): string | null => this.accessToken;
  getRefreshToken = (): string | null => this.refreshToken;
  clearTokens(): void { this.accessToken = null; this.refreshToken = null; }
}
```

**`cryption.service.ts`**
```typescript
@Injectable({ providedIn: 'root' })
export class CryptionService {
  generateIdempotencyKey(): string {
    return crypto.randomUUID();  // native browser API, no library needed
  }
}
```

### Step 2: AuthService (Signals + ROPC)

- Inject `HttpClient`, `StorageService`, `Router`
- `#userSignal = signal<UserProfile | null>(null)`
- `isAuthenticated = computed(() => this.#userSignal() !== null)`
- `login()`: POST to `/connect/token`, call `setTokens()`, decode JWT payload for `UserProfile`, set signal
- `logout()`: clear storage, set signal to null, navigate to `/auth/login`

### Step 3: Functional Interceptors

**`jwt.interceptor.ts`**
```typescript
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const token = storage.getAccessToken();
  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
```

**`error.interceptor.ts`**
- Catch 401 → call `AuthService.logout()` (lazy inject to avoid circular)
- Catch 409 → emit to a `ToastService.show({ type: 'conflict', ... })`
- Catch 429 → emit rate-limit toast with `Retry-After` header value
- Catch 503 → emit saga-pending toast

### Step 4: Auth Guards

```typescript
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) return true;
  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: inject(ActivatedRouteSnapshot) }
  });
};
```

### Step 5: LoginComponent

- `FormGroup` with `email` + `password` controls
- On submit: disable form, call `authService.login()`, re-enable on error
- Server errors mapped: `invalid_grant` → "Invalid email or password"
- Use `@if (loading())` signal-based loading state on submit button

### Step 6: RegisterComponent

- Full reactive form with cross-field `confirmPassword` validator
- Server RFC 7807 `errors` object mapped to per-field `setErrors()`
- On success: auto-trigger login flow

### Step 7: App config wiring

```typescript
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
    provideAnimations(),
  ]
};
```

---

## Dependencies

- None (no `angular-oauth2-oidc` in Phase 1 — adds complexity before PKCE needed)
- Native `crypto.randomUUID()` for idempotency keys

---

## Open Questions

1. Does IdentityServer return a `UserInfo` endpoint or is the profile embedded in the JWT claims?
2. Is there a dedicated `client_secret` for ROPC or is it a public client?
3. What JWT claim holds the patient ID for `/api/patients/me` calls?
