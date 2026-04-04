# HealthBooking — Project Constitution

## Status: approved

## 1. Project Identity

| Field | Value |
|---|---|
| **Project Name** | HealthBooking |
| **Type** | Healthcare Appointment Single Page Application (SPA) |
| **Framework** | Angular 18+ (Standalone Components, Signals) |
| **Backend** | .NET 9 Microservices |
| **Scale** | Small-to-Medium clinic → extensible to hospital group |
| **Date Constituted** | 2026-04-04 |

---

## 2. Mission Statement

HealthBooking is a **patient-first** Angular SPA that enables patients to discover healthcare providers, browse real-time appointment slots, and securely book appointments — with zero tolerance for double-bookings and zero JWT tokens stored in browser storage.

---

## 3. Backend Architecture Contract

### API Gateway
- **Base URL (dev):** `http://localhost:5000`
- All feature APIs proxied through the gateway via `/api/*`
- Error format: **RFC 7807 Problem Details** (`application/problem+json`)

### Duende IdentityServer
- **Authority URL (dev):** `http://localhost:5005`
- **Dev flow:** Resource Owner Password Credentials (ROPC)
- **Prod flow:** Authorization Code + PKCE (architecture must support seamless upgrade)
- **Token endpoint:** `http://localhost:5005/connect/token`
- **Scopes:** `openid profile healthbooking.api offline_access`

### Microservices (via Gateway)
| Service | Gateway Route | Notes |
|---|---|---|
| Patient Service | `/api/patients/*` | Profile, registration |
| Provider Service | `/api/providers/*` | Search, detail |
| Slot Service | `/api/slots/*` | Redis-cached availability |
| Appointment Service | `/api/appointments/*` | Idempotency-Key required |
| Notification Service | `/api/notifications/*` | Email/SMS queuing |

### Critical Status Codes
| Code | Meaning | Required UX |
|---|---|---|
| 401 | Unauthorized | Auto-logout + redirect to /auth/login |
| 409 | Slot Conflict (locked) | Show "Slot just taken" toast + reload slots |
| 429 | Rate Limited | Show retry countdown toast |
| 503 | Saga in progress / Service unavailable | Show "processing" spinner, poll or retry |

---

## 4. Non-Negotiable Architectural Principles

### 4.1 Zero-Trust Security
- **NO JWT in localStorage or sessionStorage** — prevents XSS token theft
- Tokens stored exclusively in **in-memory** via `StorageService` (plain class property, not persisted)
- `HttpOnly` refresh token cookie handled by backend (future)
- All HTTP requests carry Bearer token via `JwtInterceptor`

### 4.2 Idempotency-First Booking
- Every `POST /api/appointments` call MUST include an `Idempotency-Key` header (UUID v4)
- The key is generated once per booking session by `CryptionService`
- The same key is reused on network retries → prevents double-booking
- Key is cleared only after a successful `201 Created` or terminal `409 Conflict`

### 4.3 Saga Resiliency
- 503 responses during booking trigger a "pending" UX state with polling
- 409 responses abort the current booking attempt and refresh slot availability
- `ErrorInterceptor` handles 401 globally; feature interceptors handle 409/503

### 4.4 Reactivity via Signals
- All slot availability and appointment history state managed via `signal()` / `computed()`
- No NgRx or external state library — Signals provide sub-second reactivity at this scale
- Services expose `readonly` signal getters; components never mutate signals directly

### 4.5 Standalone-First Angular
- Zero NgModules in feature code
- All components use `standalone: true`
- DI via `inject()` function, never constructor injection
- HTTP via `provideHttpClient(withInterceptors([...]))` with functional interceptors

---

## 5. Folder Architecture (Core/Shared/Features)

```
src/
├── app/
│   ├── core/                          # Singleton services, interceptors, guards
│   │   ├── auth/
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.guard.ts
│   │   │   └── oidc.config.ts
│   │   ├── interceptors/
│   │   │   ├── jwt.interceptor.ts
│   │   │   └── error.interceptor.ts
│   │   ├── services/
│   │   │   ├── storage.service.ts     # In-memory token store
│   │   │   └── cryption.service.ts    # UUID / Idempotency-Key generator
│   │   └── models/
│   │       └── problem-details.model.ts  # RFC 7807
│   │
│   ├── shared/                        # Reusable UI components, pipes, directives
│   │   ├── components/
│   │   │   ├── spinner/
│   │   │   ├── toast/
│   │   │   ├── error-boundary/
│   │   │   └── avatar/
│   │   ├── directives/
│   │   └── pipes/
│   │
│   ├── features/
│   │   ├── auth/                      # Feature: Auth
│   │   ├── slot-discovery/            # Feature: Provider & Slot Search
│   │   ├── booking-engine/            # Feature: Idempotent Booking Wizard
│   │   ├── patient-dashboard/        # Feature: Profile + History
│   │   └── notifications/            # Feature: Notification Preferences
│   │
│   ├── app.config.ts                  # provideRouter, provideHttpClient, interceptors
│   ├── app.routes.ts                  # Top-level lazy routes
│   └── app.component.ts
│
├── environments/
│   ├── environment.ts                 # Dev config
│   └── environment.prod.ts           # Prod config
│
└── proxy.conf.json                    # Dev proxy → API Gateway :5000 + IS :5005
```

---

## 6. Environment Configuration Contract

```typescript
// environment.ts (strict typing)
export interface AppEnvironment {
  production: boolean;
  apiBaseUrl: string;
  identityServerUrl: string;
  clientId: string;
  scopes: string;
  authFlow: 'ropc' | 'pkce';
}

export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:5000',
  identityServerUrl: 'http://localhost:5005',
  clientId: 'healthbooking-spa-dev',
  scopes: 'openid profile healthbooking.api offline_access',
  authFlow: 'ropc',
};
```

---

## 7. Proxy Configuration

```json
// proxy.conf.json
{
  "/api": {
    "target": "http://localhost:5000",
    "secure": false,
    "changeOrigin": true,
    "logLevel": "debug"
  },
  "/connect": {
    "target": "http://localhost:5005",
    "secure": false,
    "changeOrigin": true,
    "logLevel": "debug"
  }
}
```

---

## 8. Features In Scope

| # | Feature | Priority | Complexity |
|---|---|---|---|
| 1 | **Auth** — Login/Register, ROPC → PKCE, token lifecycle | P0 | High |
| 2 | **Slot Discovery** — Provider search, real-time slot browsing (Redis) | P0 | Medium |
| 3 | **Booking Engine** — Idempotent booking wizard, saga handling | P0 | High |
| 4 | **Patient Dashboard** — Profile mgmt, appointment history | P1 | Medium |
| 5 | **Notifications** — Preferences, in-app toast, email/SMS status | P2 | Low |

---

## 9. Design System Principles ("Patient-First UI")

- **Loading states:** Every async action shows a skeleton or spinner (saga latencies can be 2-5s)
- **Optimistic UI:** Cancellation updates local signal immediately; rolls back on error
- **Error boundaries:** Each feature route has an error boundary component
- **Accessibility:** WCAG 2.1 AA minimum — form labels, ARIA roles, color contrast
- **Responsive:** Mobile-first (patients book on phones), breakpoints: 375px / 768px / 1280px

---

## 10. Implementation Phases

| Phase | Features | Milestone |
|---|---|---|
| **Phase 1** | Auth + Interceptor Plumbing + Core services | Working login, token in memory, all HTTP piped through interceptors |
| **Phase 2** | Slot Discovery (Signal-based read-heavy) | Browse providers, see real-time slot availability |
| **Phase 3** | Idempotent Booking Flow (transaction-heavy) | End-to-end booking with idempotency + saga UX |
| **Phase 4** | Patient Dashboard + Notifications | Full patient journey complete |

---

## 11. Definition of Done (per feature)

- [ ] Component uses `standalone: true` and `inject()` for DI
- [ ] All reactive state uses `signal()` / `computed()`
- [ ] No token ever written to localStorage/sessionStorage
- [ ] Idempotency-Key applied to all appointment mutation calls
- [ ] RFC 7807 error responses mapped to user-readable messages
- [ ] 401/409/429/503 handled by appropriate interceptor or component
- [ ] Mobile-responsive layout verified at 375px
- [ ] Loading and error UI states implemented
