# Week 1 — Technical Change Log
## Branch: `week-1/scaffold-core-infrastructure`
## Merged into: `main`

---

## Overview

Week 1 establishes the **entire foundational infrastructure** the rest of the application builds upon. No feature UI is written yet — this week is about getting the architecture right before a single patient-facing screen exists. Every decision made here is load-bearing.

---

## Files Created / Modified

---

### `proxy.conf.json` *(new)*

**Purpose:** Eliminates CORS issues during local development without touching the backend.

**Why this approach is best practice:**
The Angular dev server runs on `localhost:4200` while the API Gateway runs on `localhost:5000` and IdentityServer on `localhost:5005`. Browsers block cross-origin requests unless the backend sends `Access-Control-Allow-Origin` headers. During development, configuring CORS on the .NET backend adds noise to the backend codebase and couples it to a frontend URL.

The Angular CLI proxy (`proxyConfig` in `angular.json`) intercepts requests at the dev server level and forwards them to the target — from the browser's perspective, all requests go to `localhost:4200`, so no CORS preflight is triggered.

**What it does:**
- Any request to `/api/*` → forwarded to `http://localhost:5000` (API Gateway)
- Any request to `/connect/*` → forwarded to `http://localhost:5005` (Duende IdentityServer token endpoint)
- `changeOrigin: true` rewrites the `Host` header to match the target (required by some servers)
- `logLevel: "debug"` prints proxied requests to the terminal, making it easy to see what's being forwarded

**Production impact:** Zero. `proxy.conf.json` is only used by `ng serve`. Production deployments use a real reverse proxy (nginx / Azure API Management) that handles routing natively.

---

### `angular.json` — `serve.options.proxyConfig` *(modified)*

**Purpose:** Registers `proxy.conf.json` with the Angular CLI dev server.

**Why:** Without this entry, `proxy.conf.json` is just a file on disk — the dev server won't pick it up. Adding it to the `serve` architect configuration means every `ng serve` automatically applies the proxy rules.

**What it does:** The `proxyConfig` key tells `@angular-devkit/build-angular:dev-server` to load the proxy configuration before starting the server.

---

### `angular.json` — `build.configurations.production.fileReplacements` *(modified)*

**Purpose:** Swaps `environment.ts` for `environment.prod.ts` at prod build time.

**Why this approach is best practice:**
Angular's `fileReplacements` is the canonical way to handle environment-specific configuration. The alternative (checking `NODE_ENV` at runtime) ships all environment configs to the browser and requires a branching check on every config read. With `fileReplacements`, the unused environment file is tree-shaken out entirely — the prod bundle contains zero references to `localhost`.

**What it does:** When `ng build --configuration production` runs, the TypeScript compiler sees `environment.prod.ts` as if it were `environment.ts`. Both files export the same `AppEnvironment` interface, ensuring type-safety across environments.

---

### `src/environments/environment.ts` *(new)*

**Purpose:** Typed, centralized development configuration — single source of truth for all environment-specific values.

**Why typed interface (`AppEnvironment`):**
Most Angular projects use untyped environment objects, leading to runtime errors when a property is misspelled or missing in one environment file. By exporting an `AppEnvironment` interface that both files must satisfy, TypeScript catches mismatches at compile time — not in production.

**Key fields:**
- `apiBaseUrl`: The API Gateway base URL. Used by services to build request paths.
- `identityServerUrl`: Duende IdentityServer authority. Used by auth configuration.
- `clientId`: The OAuth client identifier registered in IdentityServer.
- `authFlow: 'ropc' | 'pkce'`: Allows `AuthService` to branch flow behavior without code changes — just a config swap.

---

### `src/environments/environment.prod.ts` *(new)*

**Purpose:** Production environment values — real URLs, PKCE flow enabled.

**Why `authFlow: 'pkce'` in prod:**
ROPC (Resource Owner Password Credentials) is a deprecated OAuth 2.0 flow that requires the SPA to handle raw user passwords. It is acceptable in controlled dev environments but violates OAuth 2.0 security best practices for production. PKCE (Proof Key for Code Exchange) never exposes the password to the SPA — the browser is redirected to IdentityServer's login UI. Specifying the flow in config means `AuthService` can support both without a conditional compile.

---

### `src/app/core/models/problem-details.model.ts` *(new)*

**Purpose:** TypeScript interface for RFC 7807 "Problem Details for HTTP APIs" — the standard error format used by all .NET 9 ASP.NET Core endpoints.

**Why RFC 7807 matters:**
Without a standard error contract, every API endpoint can return errors in a different shape. RFC 7807 defines a machine-readable JSON error envelope with predictable fields. The .NET backend emits this automatically via `ProblemDetails` middleware. By defining this interface here, every service and interceptor in the SPA can deserialize errors into a strongly-typed object and present specific, helpful messages to users.

**What it does:**
- `errors: Record<string, string[]>`: The validation errors map. Key is the field name (e.g. `"Email"`), value is an array of messages. This allows the login and register forms to map server-side validation errors directly to Angular form controls.
- All other fields are standard RFC 7807 fields documented in the interface JSDoc.

---

### `src/app/core/services/storage.service.ts` *(new)*

**Purpose:** In-memory token store — the security cornerstone of the entire application.

**Why in-memory and NOT localStorage:**

`localStorage` is synchronously readable by any JavaScript running on the page. If an attacker injects a single XSS payload (via a compromised dependency, a DOM injection, etc.), they can steal all tokens with `localStorage.getItem('access_token')` and exfiltrate them to their server.

In-memory storage (a plain TypeScript class field) is inaccessible to injected scripts because there is no global API to read private class fields from an external context. The access token exists only in the application's own JavaScript heap. This is the Zero-Trust security requirement for healthcare data.

**Trade-off:** Tokens are cleared on page reload (user must re-authenticate). This is acceptable — a refresh token strategy (via `HttpOnly` cookie, not accessible to JS) can be layered in Phase 4+ to provide silent re-authentication without sacrificing the security model.

**What it does:**
- `#accessToken` / `#refreshToken`: JavaScript private class fields (`#`), which are truly private even within the same module scope.
- `setTokens()`: Called by `AuthService` after a successful token exchange.
- `getAccessToken()`: Called by `JwtInterceptor` to attach Bearer headers.
- `clearTokens()`: Called by `AuthService.logout()`.
- `hasToken()`: Boolean guard used by auth guards.

---

### `src/app/core/services/cryption.service.ts` *(new)*

**Purpose:** Cryptographic utilities service — currently responsible for Idempotency-Key generation.

**Why `crypto.randomUUID()` instead of a UUID library:**
The Web Crypto API (`crypto.randomUUID()`) is built into all modern browsers (Chromium 92+, Firefox 95+, Safari 15.4+) and produces cryptographically random UUID v4 values. Adding a `uuid` npm package would increase bundle size, introduce a dependency update cadence, and add supply-chain risk — for no benefit over the native API.

**Why idempotency keys matter:**
The Appointment microservice performs double-booking prevention using this key. If a patient taps "Confirm Booking" and the network request fails mid-flight, the frontend retries with the **same** key. The server recognizes the duplicate and returns the original response instead of creating a second appointment. Without this mechanism, a slow mobile connection could book the same slot twice.

**Lifecycle of a key:**
1. Generated once when the patient enters the Booking Wizard (`BookingSessionStore.initSession()`)
2. Included in every `POST /api/appointments` retry via the `Idempotency-Key` header
3. Cleared only after a terminal response: `201 Created` or `409 Conflict`

---

### `src/app/shared/components/toast/toast.service.ts` *(new)*

**Purpose:** Global, signal-based notification queue — the single source of truth for all in-app alerts.

**Why signals instead of a BehaviorSubject:**
Angular Signals (`signal()`) are synchronous and glitch-free. Unlike RxJS `BehaviorSubject`, they don't require subscription management (`subscribe()` / `unsubscribe()`) in the consumer. The `ToastContainerComponent` simply reads `toastService.toasts()` in its template and Angular's change detection automatically re-renders when the signal changes. This produces cleaner, less error-prone component code.

**Auto-dismiss strategy:**
Different toast types have different urgency:
- `success` / `info`: 4 seconds — informational, low urgency
- `error` / `warning`: 6 seconds — requires more reading time
- `conflict` / `saga-pending`: Manual dismiss — these require patient action (re-select a slot, wait for processing). Auto-dismissing them would hide critical booking state information.

**3-toast cap:** The UI caps at 3 visible toasts. If a 4th toast arrives before the others dismiss, the oldest is dropped. This prevents the notification area from stacking uncontrollably during rapid API calls.

---

### `src/app/shared/components/toast/toast-item.component.ts` *(new)*

**Purpose:** Renders a single toast notification with type-based styling and a dismiss button.

**Why standalone component:**
No module needed. The component is imported directly by `ToastContainerComponent`. This is Angular 18 best practice — standalone components are tree-shakable and independently testable.

**Accessibility:**
- `role="alert"` and `aria-live="assertive"` on error/conflict toasts ensures screen readers announce them immediately.
- `aria-label="Dismiss notification"` on the close button gives keyboard users and screen reader users a meaningful button label.

**`input.required<Toast>()`:**
Uses Angular 18's new `input()` function instead of `@Input()` decorator. `input.required()` enforces that the parent must pass this property at compile time — if a developer tries to use `<app-toast-item />` without providing a `toast`, TypeScript will error.

---

### `src/app/shared/components/toast/toast-container.component.ts` *(new)*

**Purpose:** Hosts and renders all active toasts. Placed once in `AppComponent`.

**Why placed in `AppComponent`:**
Toasts are application-global — they can be triggered from any service (interceptors, booking engine, auth errors, etc.). Placing the container at the root ensures it is always rendered regardless of which route the user is on. It sits outside of any feature's router outlet, so navigating away from a page does not destroy the toast overlay.

**`@for ... track toast.id`:**
Angular 18's new `@for` control flow with `track` is used instead of `*ngFor`. `track` by `id` ensures Angular only re-renders changed toast items instead of destroying and re-creating the entire list on every signal update — critical for smooth toast animations.

---

### `src/app/shared/components/spinner/spinner.component.ts` *(new)*

**Purpose:** Reusable loading indicator with configurable size and accessible label.

**Why a shared component instead of per-feature CSS:**
The spinner is used in at least 8 places across the application (login, register, slot loading, booking confirmation, saga-pending state, profile saving, appointment history loading, notification prefs loading). A shared component means changes to the spinner design propagate everywhere. Duplicating CSS in each feature is an anti-pattern.

**`size = input<'sm'|'md'|'lg'>('md')`:**
Typed union input with a default value — no runtime type errors possible. `'sm'` is used in buttons, `'md'` is full-page, `'lg'` is used for the saga-pending booking state.

---

### `src/app/app.config.ts` *(modified)*

**Purpose:** Root `ApplicationConfig` — the Angular 18 equivalent of `AppModule`.

**`provideRouter(routes, withComponentInputBinding())`:**
`withComponentInputBinding()` is a Router feature flag that allows route parameters (e.g. `:id` in `/providers/:id`) to be received directly as component `@Input()` or `input()` values. Without it, components would need to inject `ActivatedRoute` and subscribe to `paramMap` — more boilerplate, harder to test. With it, `ProviderDetailComponent` can simply declare `id = input<string>()` and Angular wires it automatically.

**`provideHttpClient(withInterceptors([]))`:**
The interceptors array is intentionally empty in Week 1. The infrastructure is in place — `JwtInterceptor` and `ErrorInterceptor` are added in Week 2 when the services they depend on (`AuthService`, `ToastService`) will exist. An empty array is functionally identical to no interceptors.

**`provideAnimations()`:**
Required for toast slide-in animations. Adding it here ensures it is bootstrapped once at the application level.

---

### `src/app/app.component.ts` *(modified)*

**Purpose:** Root shell — stripped to the minimum. All layout lives in feature shells.

**Why inline template:**
The default `app.component.html` contained Angular's demo content (links, badges, etc.). Replacing it with a 3-line inline template removes all of that and makes the root component's responsibility explicit: provide the router outlet and the toast container.

**`<app-toast-container />`:**
Placed here instead of inside any feature component so it survives all route transitions.

---

### `src/app/app.routes.ts` *(modified)*

**Purpose:** Top-level routing configuration with lazy-loaded feature routes.

**Why lazy loading:**
Each `loadChildren: () => import(...)` creates a separate JS chunk. When a patient visits `/auth/login`, they download only the Auth feature bundle — not the Booking Engine, not the Dashboard — because they don't need them yet. This directly improves Time to Interactive (TTI), which is critical for mobile users on clinic WiFi.

The commented-out routes serve as a clear roadmap: each week's implementation uncomments one line and wires a real feature module. This makes code reviews easy — the diff is minimal and self-documenting.

---

## Build Verification

```
ng build --configuration development
✓ Application bundle generation complete. [~7s]
✓ No TypeScript errors
✓ No ESLint warnings
```

---

## Week 1 Summary

| Category | Count |
|---|---|
| New files | 10 |
| Modified files | 4 |
| TypeScript strict errors | 0 |
| Bundle size (initial) | ~1.54 MB (dev, unoptimized) |
| Core services ready | StorageService, CryptionService, ToastService |
| Shared components ready | SpinnerComponent, ToastItemComponent, ToastContainerComponent |
| Security architecture | Zero localStorage, in-memory tokens, RFC 7807 error model |

**Unblocks Week 2:** Auth feature can now import `StorageService`, `CryptionService`, `ProblemDetails`, and use `ToastService` for error feedback.
