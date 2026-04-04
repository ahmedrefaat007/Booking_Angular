# Booking Engine — Tasks

## Status: approved

## Progress: 0/20 tasks

---

### Phase 3.1 — Models & Store

- [ ] Create `SlotContext`, `AppointmentRequest`, `AppointmentResponse` interfaces under `booking-engine/models/`
- [ ] Create `BookingSession` state interface with all fields: `idempotencyKey`, `slotContext`, `notes`, `status`, `result`, `errorDetail`, `pollAttempts`
- [ ] Implement `BookingSessionStore` with private `signal<BookingSession>()` and all `computed()` readers
- [ ] Add `initSession(slot: SlotContext)` — generates idempotency key via `CryptionService`, sets slot context
- [ ] Add `clearSession()` — resets to `initialState`
- [ ] Add `setStatus()`, `setResult()`, `setError()`, `incrementPollAttempts()` mutation methods

### Phase 3.2 — AppointmentService

- [ ] Implement `book(req, idempotencyKey): Observable<AppointmentResponse>` — POST with `Idempotency-Key` header
- [ ] Implement `pollPendingByKey(key): Observable<AppointmentResponse>` — GET pending endpoint
- [ ] Add error passthrough (do NOT swallow errors — let `errorInterceptor` and components handle them)

### Phase 3.3 — Booking Wizard Container

- [ ] Create `BookingWizardComponent` (standalone) as wizard container
- [ ] Implement step routing logic using a `currentStep = signal<'review'|'confirming'|'result'>('review')`
- [ ] Implement `submitBooking()` — sets status to `submitting`, calls `AppointmentService.book()`
- [ ] Handle `201` response: set result, set status `success`, advance to `result` step
- [ ] Handle `409` response: set status `conflict`, show toast, clear session, navigate to `/providers`
- [ ] Handle `503` response: set status `polling`, call `startPolling(key)`
- [ ] Implement `startPolling(key)` using `interval(3000).pipe(take(10), switchMap(...), takeUntilDestroyed())`
- [ ] Handle poll exhaustion (max 10 attempts): set status `error` with timeout message

### Phase 3.4 — Wizard Step Components

- [ ] Create `StepReviewComponent` — displays `SlotContext` summary card, notes textarea with live char count (signal-computed), Confirm + Cancel buttons
- [ ] Create `StepConfirmingComponent` — saga-aware spinner, dynamic message from `status()` signal
- [ ] Create `StepResultComponent` — success card (appointment ID, datetime, provider) OR error card with RFC 7807 `detail` + "Start Over" action

### Phase 3.5 — Guard & Routing

- [ ] Implement `bookingWizardGuard` — redirect to `/providers` if `store.slotContext()` is null
- [ ] Create `booking-engine.routes.ts` with lazy route `/booking/wizard` protected by `bookingWizardGuard`
- [ ] Register route in `app.routes.ts` with `authGuard` wrapping
