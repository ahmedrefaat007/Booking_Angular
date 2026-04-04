# Week 2 — Technical Change Log
## Branch: `week-2/auth-feature`
## Merged into: `main`

---

## Overview

Week 2 implements the **complete security perimeter of the application**. Every other feature in weeks 3–6 depends on this layer being correct. Three categories of work: identity (AuthService + models), perimeter (interceptors), and UI (login/register forms with server-error mapping).

---

## Files Created / Modified

---

### `src/app/core/auth/models/` *(4 new files)*

**`token-response.model.ts`**
The contract for what Duende IdentityServer returns after a successful token exchange. Using a typed interface instead of `any` means TypeScript catches field name typos at compile time. The `access_token` and optional `refresh_token` fields are exactly what `StorageService.setTokens()` expects — the types flow through the codebase with zero casting.

**`login-request.model.ts`**
Maps exactly to what the ROPC `POST /connect/token` call needs. Using `username` (not `email`) because ROPC uses the `username` parameter name by OAuth 2.0 spec. The form uses `email` as the label, but maps to `username` on submit — this keeps the UI UX-friendly while the API contract is preserved.

**`register-request.model.ts`**
Maps to `POST /api/patients/register`. `phoneNumber` is optional (`?:`) matching the database schema where phone is not required on signup.

**`user-profile.model.ts`**
Represents the decoded JWT payload claims from IdentityServer. Using standard OpenID Connect claim names (`sub`, `given_name`, `family_name`) allows this interface to work with any OIDC provider without modification. `sub` is the primary patient identifier used in all downstream API calls.

---

### `src/app/core/auth/oidc.config.ts` *(new)*

**Purpose:** Centralises all OIDC constants derived from the environment.

**Why a separate config file:**
`AuthService` would otherwise contain raw string concatenations like `` `${environment.identityServerUrl}/connect/token` ``. Externalising these into `OIDC_CONFIG` (a `const` object) means:
1. A single place to update URLs if IdentityServer moves
2. The `as const` assertion makes all values `readonly` at the type level — no accidental runtime mutation
3. Test files can import `OIDC_CONFIG` and assert on specific values without importing `environment` directly

---

### `src/app/core/auth/auth.service.ts` *(new)*

**Purpose:** The authentication brain of the application — manages the full token lifecycle.

**Signal-based state over BehaviorSubject:**
`#userSignal = signal<UserProfile | null>(null)` is a private mutable signal. `isAuthenticated` and `currentUser` are public `computed()` signals derived from it. This is intentionally asymmetric:
- Components and guards read `isAuthenticated()` and `currentUser()` — they react to changes
- Only `AuthService` itself can mutate `#userSignal` — enforced by the private accessor

This eliminates the bug-prone pattern of having multiple services subscribe to an auth BehaviorSubject and potentially act on stale data.

**ROPC login flow:**
```
URLSearchParams → POST /connect/token → TokenResponse
→ StorageService.setTokens() → #decodeJwtPayload() → #userSignal.set()
→ router.navigateByUrl(returnUrl)
```
`URLSearchParams` is used to serialize the body as `application/x-www-form-urlencoded` — the content type required by the OAuth 2.0 token endpoint (not JSON). `HttpHeaders` sets this explicitly.

**`#decodeJwtPayload()` — why no jwt-decode library:**
A JWT is three base64url-encoded segments separated by dots. The payload (middle segment) contains all the claims we need. Decoding base64url is two string replacements + `atob()` — a native browser API. Adding `jwt-decode` (2.4kB) for this single operation is unnecessary weight.

**Circular DI avoidance — `app:unauthorized` event:**
`ErrorInterceptor` needs to call `AuthService.logout()` when it sees a 401. But `AuthService` depends on `HttpClient`, and `HttpClient`'s interceptor pipeline depends on `ErrorInterceptor`. Injecting `AuthService` directly into `ErrorInterceptor` creates an Angular DI circular dependency error at runtime.

Solution: `ErrorInterceptor` dispatches `new CustomEvent('app:unauthorized')` via `window.dispatchEvent()`. `AuthService` listens for this event in its constructor. This decouples the two services — the interceptor doesn't need to know about `AuthService` at all. This is a standard pattern used in large Angular applications.

**`refreshToken()` stub:**
Returns `EMPTY` with a `console.warn()` in Phase 1. The stub is important because it defines the interface contract — future callers (e.g. a token-refresh interceptor in Phase 4) can call `authService.refreshToken()` today and the code will compile. The implementation is swapped in later without changing call sites.

---

### `src/app/core/auth/auth.guard.ts` *(new)*

**Purpose:** Protects all routes that require authentication.

**`CanActivateFn` (functional guard) over class guard:**
Angular 14+ supports functional guards that receive route/state as arguments and return `true | UrlTree`. They are:
- Tree-shakable: unused guards don't end up in the bundle (unlike class guards with `@Injectable`)
- Testable without Angular TestBed: just call the function
- Consistent with the standalone / functional interceptor pattern used throughout

**`returnUrl` pattern:**
If a patient bookmarks `/dashboard/appointments` and visits it while logged out, the guard redirects to `/auth/login?returnUrl=%2Fdashboard%2Fappointments`. After login, `LoginComponent` reads this param and `AuthService.login()` navigates there directly. Without this, patients would always land on `/dashboard` and lose their navigation context.

---

### `src/app/core/auth/no-auth.guard.ts` *(new)*

**Purpose:** Prevents authenticated users from seeing the login/register screens.

**Why this matters:**
Without `noAuthGuard`, an authenticated patient who types `/auth/login` in the address bar would see the login form with no way to know they're already logged in. The guard redirects them to `/dashboard` instantly — consistent with how Gmail, GitHub, and all major apps handle this.

---

### `src/app/core/interceptors/jwt.interceptor.ts` *(new)*

**Purpose:** The HTTP pipeline enforcer — attaches `Authorization: Bearer` to every outgoing request.

**`req.clone()` immutability:**
Angular `HttpRequest` objects are immutable by design. `req.clone({ setHeaders: { Authorization: ... } })` creates a new request object with the header added. The original request is unchanged. This is a fundamental requirement of the HTTP interceptor pipeline — interceptors must not mutate the request in place.

**Null check before attaching:**
```typescript
if (!token) { return next(req); }
```
This one check is the difference between the interceptor working correctly and breaking every unauthenticated call. The `/connect/token` request itself has no Bearer token (it's sending credentials *to* get one). The `/api/patients/register` call is public. Without this check, both would fail with a `null` Bearer token.

**Pipeline order matters:**
In `app.config.ts`, `jwtInterceptor` is listed **before** `errorInterceptor`. Angular 18 processes interceptors in the order they are registered for outgoing requests. `jwtInterceptor` attaches the token, then `errorInterceptor` handles whatever response comes back. If the order were reversed, `errorInterceptor` would be wrapping an unauthenticated request.

---

### `src/app/core/interceptors/error.interceptor.ts` *(new)*

**Purpose:** Centralised HTTP error handling for the four critical status codes defined in the constitution.

**Why centralised instead of per-component:**
Without this interceptor, every component that makes an HTTP call would need its own `catchError` handling for 401/409/503. That's 15+ components all duplicating the same logic. One interceptor handles it once, correctly, consistently.

**401 → Custom DOM event (not direct logout):**
See `AuthService` notes above. `window.dispatchEvent(new CustomEvent('app:unauthorized'))` is the circular-DI workaround. It is intentionally a simple string event — no payload needed because `AuthService.logout()` reads no information, it just clears state.

**409 → Conflict toast with manual dismiss:**
409 means a slot was locked between the time the patient browsed and tried to book. This is not an error the patient caused — it's an expected race condition. The toast uses `type: 'conflict'` (orange, manual dismiss) because the patient needs to read it and understand they must re-select a slot. Auto-dismissing it would leave them confused about why their booking failed.

**503 → Saga-pending toast:**
The .NET Booking Saga is an asynchronous distributed transaction. When the orchestrator is waiting for all services to respond, it returns 503. The toast uses `type: 'saga-pending'` (purple, manual dismiss). The `BookingWizardComponent` (Week 4) will show its own polling UI — the toast is a universal backstop for 503s outside the booking flow.

**Re-throwing errors:**
```typescript
return throwError(() => error);
```
After showing the toast, the error is re-thrown. This allows components to still catch errors in their own `.subscribe({ error: ... })` handlers for component-specific behaviour (e.g., re-enabling a form after submission failure). Without re-throwing, components would never see errors that the interceptor already handled.

---

### `src/app/features/auth/login/login.component.ts` *(new)*

**Purpose:** Patient login UI with Reactive Forms and server-error mapping.

**`loading = signal(false)` pattern:**
The submit button's `[disabled]="loading()"` prevents double-submission. Double-submitting a login form can create race conditions (two simultaneous token exchanges). The signal is set to `true` before the API call and `false` only in the `error` callback (not `complete`) because `AuthService.login()` navigates away on success — the component is destroyed.

**`form.disable()` on submit:**
Disabling the entire form while in-flight prevents the patient from editing fields and creating a confusing state where the displayed values differ from what was submitted.

**Server error mapping:**
ROPC 401 responses from IdentityServer use `error: "invalid_grant"` in the token response body, not RFC 7807. The component checks `err.status === 400` (IdentityServer returns 400 for bad credentials) and the `title` of the error. This defensive check handles both IdentityServer's error format and any RFC 7807 errors the API gateway might return.

---

### `src/app/features/auth/register/register.component.ts` *(new)*

**Purpose:** Patient registration with cross-field validation and RFC 7807 field error mapping.

**`passwordMatchValidator` (cross-field validator):**
Angular's built-in validators only cover single controls. Cross-field validation (password confirmation) requires a `ValidatorFn` on the `FormGroup` itself, not on a control. The validator reads both `password` and `confirmPassword` from the parent group and returns `{ passwordMismatch: true }` if they differ. The template checks `form.errors?.['passwordMismatch']` (group-level, not control-level).

**RFC 7807 field error mapping:**
```typescript
for (const [field, messages] of Object.entries(problem.errors)) {
  const ctrl = this.form.get(field.charAt(0).toLowerCase() + field.slice(1));
  ctrl?.setErrors({ serverError: messages[0] });
}
```
The backend returns Pascal-case field names (`"Email"`, `"FirstName"`). Angular form controls use camelCase. The `charAt(0).toLowerCase()` transform bridges this without a dependency on a naming convention library. This means backend validation errors (duplicate email, weak password by server rules) appear directly on the relevant form control — the patient sees exactly which field needs fixing.

**Auto-login after registration:**
After `POST /api/patients/register` succeeds, `register()` calls `login()` automatically. The patient registers and lands on the dashboard without having to log in again — standard UX expectation.

---

### `src/app/features/auth/callback/oidc-callback.component.ts` *(new)*

**Purpose:** PKCE authorization code callback handler — Phase 1 stub.

**Why create a stub now:**
The route `/auth/callback` is registered. If a future PKCE redirect points to it before Phase 4 implements it, the user sees a spinner instead of a broken page. The component also serves as a placeholder that clearly documents what Phase 4 must implement (code comment in the file).

---

### `src/app/features/auth/auth.routes.ts` *(new)*

**Purpose:** Auth feature route configuration with lazy-loaded components.

**`loadComponent` (component-level lazy loading):**
Each auth page is a separate JS chunk (see build output: `login-component: 8.52 kB`, `register-component: 14.11 kB`). A patient visiting `/auth/login` downloads only the login component code — not the register component. This is Angular 18's `loadComponent` — more granular than `loadChildren` which loads an entire route module.

**`noAuthGuard` on login and register:**
Applied at the route level so the guard runs before the component is even instantiated. If the user is already authenticated, the component chunk is never downloaded.

---

### `src/app/app.config.ts` *(modified)*

**Replaced empty interceptors array** with `[jwtInterceptor, errorInterceptor]`. These are now active for all HTTP calls made anywhere in the application. The order — JWT first, error handling second — matches the natural pipeline flow.

---

### `src/app/app.routes.ts` *(modified)*

**Auth route uncommented and activated.** The `{ path: 'auth', loadChildren: ... }` entry wires the auth feature into the router. The wildcard redirect updated from `/dashboard` to `/auth/login` — appropriate because `/dashboard` doesn't exist yet (Week 5).

---

### `src/styles.scss` *(modified)*

**Global design system foundation.**

Why global styles instead of component styles:
- `auth-page`, `auth-card`, `form-group`, `btn`, `alert` classes are used across both `LoginComponent` and `RegisterComponent`. Duplicating them as component styles doubles maintenance effort.
- Typography (`body`), reset (`box-sizing: border-box`) and layout utilities need to be global.
- The `form-control--invalid` class is applied conditionally in templates — it must be in global scope or `ViewEncapsulation` will strip it.

The SCSS structure follows BEM (Block Element Modifier) naming: `.auth-card__title` (element), `.btn--primary` (modifier), `.form-control--invalid` (modifier). BEM produces self-documenting class names and prevents CSS collisions.

---

## Build Verification

```
ng build --configuration development
✓ Application bundle generation complete. [5.0s]
✓ 7 lazy chunks generated (auth components individually bundled)
✓ Login component: 8.52 kB, Register component: 14.11 kB
✓ No TypeScript errors
✓ No circular dependency warnings
```

---

## Week 2 Summary

| Category | Count |
|---|---|
| New files | 13 |
| Modified files | 3 |
| Auth models | 4 (token, login, register, profile) |
| Interceptors | 2 (jwt, error) |
| Guards | 2 (auth, no-auth) |
| Feature components | 3 (login, register, callback stub) |
| Security controls active | JWT in-memory, Bearer attachment, 401/409/429/503 handling |
| Lazy chunks created | 7 (all auth components independently bundled) |

**Unblocks Week 3:** All protected routes can now use `canActivate: [authGuard]`. HTTP calls from the Slot Discovery feature will automatically have Bearer tokens attached and error responses handled.
