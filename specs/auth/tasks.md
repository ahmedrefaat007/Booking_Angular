# Auth Feature — Tasks

## Status: approved

## Progress: 0/22 tasks

---

### Phase 1.1 — Core Infrastructure

- [ ] Create `StorageService` with `setTokens()`, `getAccessToken()`, `getRefreshToken()`, `clearTokens()` (all in-memory, no persistence)
- [ ] Create `CryptionService` with `generateIdempotencyKey()` using `crypto.randomUUID()`
- [ ] Create `ProblemDetails` interface (RFC 7807): `type`, `title`, `status`, `detail`, `errors: Record<string, string[]>`
- [ ] Create `TokenResponse` interface
- [ ] Create `LoginRequest`, `RegisterRequest`, `UserProfile` interfaces

### Phase 1.2 — AuthService

- [ ] Scaffold `AuthService` with `inject()` for `HttpClient`, `StorageService`, `Router`
- [ ] Implement `#userSignal = signal<UserProfile | null>(null)` and expose `isAuthenticated = computed(...)` and `currentUser` as readonly signals
- [ ] Implement `login(req: LoginRequest): Observable<void>` — ROPC POST to `/connect/token`
- [ ] Implement `logout(): void` — clear storage, reset signal, navigate to `/auth/login`
- [ ] Implement `register(req: RegisterRequest): Observable<void>` — POST to `/api/patients/register`
- [ ] Stub `refreshToken(): Observable<void>` (logs warning, returns `EMPTY` in Phase 1)

### Phase 1.3 — Interceptors

- [ ] Implement `jwtInterceptor: HttpInterceptorFn` — clone request with `Authorization: Bearer` if token exists
- [ ] Implement `errorInterceptor: HttpInterceptorFn` — handle 401 (logout), 409 (conflict toast), 429 (rate-limit toast), 503 (saga-pending toast)
- [ ] Register both interceptors in `app.config.ts` via `provideHttpClient(withInterceptors([...]))`

### Phase 1.4 — Guards

- [ ] Implement `authGuard: CanActivateFn` — redirect to `/auth/login?returnUrl=...` if not authenticated
- [ ] Implement `noAuthGuard: CanActivateFn` — redirect to `/dashboard` if already authenticated

### Phase 1.5 — Login Component

- [ ] Create `LoginComponent` (standalone) with reactive form: `email` (required, email) + `password` (required, minLength 8)
- [ ] Implement submit handler with loading signal, disable form while in-flight
- [ ] Map `invalid_grant` server error to form-level error message

### Phase 1.6 — Register Component

- [ ] Create `RegisterComponent` (standalone) with all fields per spec
- [ ] Implement cross-field `confirmPassword` validator
- [ ] Map RFC 7807 `errors` record to per-control `setErrors()`
- [ ] On success: auto-login and navigate to `/dashboard`

### Phase 1.7 — Routing & Wiring

- [ ] Create `auth.routes.ts` with lazy-loaded `/auth/login`, `/auth/register`, `/auth/callback`
- [ ] Create `OidcCallbackComponent` stub (spinner + "Processing..." for PKCE future)
- [ ] Add `proxy.conf.json` for `/api → :5000` and `/connect → :5005`
- [ ] Verify `angular.json` references `proxy.conf.json` in dev server config
