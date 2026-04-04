# Week 4 — Technical Change Log
## Branch: `week-4/booking-engine`
## Merged into: `main`

---

## Overview

Week 4 implements the **Booking Engine** — the most complex and risk-sensitive feature in the application. A patient selects a slot (Week 3), then the booking wizard orchestrates: collecting optional notes → submitting a booking request with an idempotency key → waiting for the .NET Booking Saga to complete → showing a final result. The saga is asynchronous by design (it coordinates multiple microservices: slot lockout, patient notification, billing pre-auth). The frontend must handle this gracefully with a polling loop, timeout recovery, and cancellation.

---

## Files Created / Modified

---

### `src/app/features/booking/models/booking.model.ts` *(new)*

**Purpose:** All booking-related TypeScript contracts.

**`BookingStatus` union type:**
```typescript
type BookingStatus = 'draft' | 'confirming' | 'confirmed' | 'pending_saga' | 'failed' | 'cancelled';
```
Using a union type over a string means TypeScript checks every `switch/if` statement against this type. If a new status is added to the backend API, it becomes a type error until the frontend handles it. `'pending_saga'` is a client-only status — it's never returned by the API; it's set by the frontend when polling times out after 30 seconds with no resolution.

**`idempotencyKey` in `BookingRequest`:**
The idempotency key is generated once per booking session (`initSession()`) and reused on any client-side retry. If the patient taps "Confirm" twice (network lag), both requests carry the same key — the backend returns the same booking response without creating a duplicate appointment. This is the RFC-defined idempotency pattern for POST endpoints.

---

### `src/app/features/booking/services/appointment.service.ts` *(new)*

**Purpose:** HTTP access to the appointment microservice.

**`Idempotency-Key` header injection:**
The header is attached at the service level, not the interceptor level, because the idempotency key is booking-specific — not every request needs one. The `jwtInterceptor` already attaches the Bearer token; adding `Idempotency-Key` here avoids polluting the interceptor pipeline with business-specific logic.

**`cancel()` generates a fresh idempotency key:**
Cancellation is a destructor — it must not reuse the booking key. A fresh `crypto.randomUUID()` ensures the cancel request is independently idempotent (the patient can tap "Cancel" twice without double-cancelling an already-cancelled booking).

---

### `src/app/features/booking/booking-session.store.ts` *(new)*

**Purpose:** Manages the complete state of a single booking session from slot selection to result.

**Single state atom pattern (same as Week 3):**
`#state = signal<BookingSessionState>({...})` holds all wizard state in one typed object. `computed()` signals expose individual fields.

**`initSession()` — one idempotency key per session:**
```typescript
idempotencyKey: this.#cryption.generateIdempotencyKey()
```
Called when the wizard route initialises with `slotId` + `providerId`. The key is generated **once** here and stored in state. All subsequent attempts to confirm the same booking reuse it. If the patient navigates away and returns (new `ngOnInit`), a new session is started with a new key.

**The Saga Polling Loop:**
```typescript
interval(3000).pipe(take(10)).subscribe({ next: (attempt) => { ... } })
```
`interval(3000)` emits every 3 seconds. `take(10)` limits it to 10 emissions (30 seconds total). This is RxJS's declarative polling pattern — no `setTimeout` chains, no manual counters (the `attempt` parameter provides the poll number automatically). The subscription is stored in `#pollSubscription` for cancellation.

**Why `interval` + `take` instead of `timer` + `retry`:**
`timer(0, 3000)` starts immediately, which would create an unnecessary double-request (the initial `book()` call just returned). Starting with `interval(3000)` waits 3 seconds before the first poll, giving the saga an initial window to complete synchronously. `take(10)` auto-completes the observable, triggering the `complete` callback where timeout handling lives.

**Polling timeout handling:**
```typescript
complete: () => {
  if (current !== 'confirmed' && current !== 'failed') {
    this.#state.update(s => ({...s, status: 'pending_saga', errorMessage: '...'}));
  }
}
```
After 10 polls with no resolution, the UI transitions to `'pending_saga'` state showing "Check your email for confirmation." The booking may still succeed asynchronously — the patient is informed, not left hanging.

**`#stopPolling()` — memory safety:**
The `#pollSubscription?.unsubscribe()` call ensures the interval is cleaned up when:
- The booking completes (success or failure)
- The patient cancels the booking
- `reset()` is called on logout

Without this, the interval would continue firing after the component is destroyed, calling `pollStatus()` with a potentially invalid auth token — a memory leak and a security concern.

**Cross-store dependency — `SlotDiscoveryStore`:**
`BookingSessionStore` injects `SlotDiscoveryStore` to read `selectedSlot()` and call `clearSelectedSlot()` after booking succeeds. This is a deliberate cross-store dependency. The alternative would be to duplicate slot data into `BookingSessionState` — leading to "two sources of truth." The slot is definitionally the `SlotDiscoveryStore`'s concern; `BookingSessionStore` reads it through a clean interface.

---

### `src/app/features/booking/booking-wizard/booking-wizard.component.ts` *(new)*

**Purpose:** The booking page — a single component driving all three wizard steps.

**One component, three steps (not three routed components):**
The wizard moves through `review → confirming → result` within a single route. Using separate routes would require:
- Three routes in `booking.routes.ts`
- Passing state between routes via query params or a store (already done, but redundant)
- Browser back-button handling per step

A single component with `store.step()` signal controlling `@if` blocks is simpler, more predictable, and avoids "back to confirming" edge cases where the browser back button would revisit a transient loading screen.

**`withComponentInputBinding()` query param reading:**
`ActivatedRoute.snapshot.queryParamMap.get('slotId')` reads the `?slotId=...&providerId=...` params set by `ProviderDetailComponent`. This works because `withComponentInputBinding()` was configured in `app.config.ts` in Week 1 — route data is bound from query params without additional DI.

**Guard-before-instantiation:**
`bookingWizardGuard` upstream checks that params exist before the component is even created. The `if (!slotId || !providerId)` check in `ngOnInit` is a defensive second layer — it handles the case where the guard is bypassed (e.g., in unit tests).

**`(input)="onNoteChange($any($event.target).value)"`:**
`$any()` is Angular's TypeScript escape hatch in templates. `$event.target` is typed as `EventTarget` which doesn't have `value`. `$any()` casts it to `any` at the template compile layer. The alternative (`FormsModule` with `ngModel`) would require two-way binding setup — for a textarea with a single onChange handler, template event binding is simpler.

---

### `src/app/features/booking/booking-wizard.guard.ts` *(new)*

**Purpose:** Prevents the wizard from loading without the required query parameters.

**Guard-over-component-check:**
The guard runs before Angular instantiates the component and downloads its JS chunk. If `slotId` is missing, the component code is never downloaded. This saves bandwidth and prevents a flash of an empty wizard.

**`router.createUrlTree(['/providers'])`:**
Returns a `UrlTree` (not a boolean `false`). `UrlTree` tells the router to navigate to a specific route instead of just blocking. The difference: `false` leaves the user at the current URL with a broken state; `createUrlTree` redirects cleanly to the provider search.

---

### `src/app/features/booking/booking.routes.ts` *(new)*

**`authGuard` AND `bookingWizardGuard` on `booking/new`:**
Two guards, evaluated in order. `authGuard` runs first — unauthenticated patients are sent to login. `bookingWizardGuard` runs second — authenticated patients without a slotId are sent to `/providers`. This prevents a patient who deleted their browser history from landing on an empty booking confirmation page.

---

### `src/app/app.routes.ts` *(modified)*

`/booking` route wired with `BOOKING_ROUTES` from `booking.routes.ts`. No top-level `authGuard` — individual routes within the feature carry their own guards, allowing future public booking confirmation pages (e.g., `/booking/confirm-email?token=...`) without changing the parent route.

---

### `src/styles.scss` *(modified)*

**Wizard layout styles added:**
- `.wizard__step--center` uses flexbox column + alignment for the confirming/result states
- `.wizard__summary-row` uses `justify-content: space-between` for the label/value pairs
- `.wizard__result--success/error/pending` uses color-coded result icons
- `.wizard__booking-id` uses `font-family: monospace` for the truncated UUID — standard for reference numbers in healthcare systems

---

## Build Verification

```
ng build --configuration development
✓ Application bundle generation complete. [3.8s]
✓ booking-wizard-component bundled as lazy chunk
✓ No TypeScript errors
✓ No circular dependency warnings
```

---

## Week 4 Summary

| Category | Count |
|---|---|
| New files | 6 |
| Modified files | 2 |
| Domain models | 1 (booking) |
| Services | 1 (appointment) |
| Signal stores | 1 (BookingSessionStore) |
| Page components | 1 (BookingWizard — 3 steps in one) |
| Guards | 1 (bookingWizardGuard) |
| Polling loop | 3s interval × 10 attempts = 30s timeout |
| Idempotency | ✓ (one key per session, reused on retry) |

**Unblocks Week 5:** The `BookingResponse` from the store is the data source for `PatientDashboardComponent` appointment history. The `cancel()` method on `AppointmentService` is called by the dashboard's cancellation flow.
