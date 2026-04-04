# Booking Engine — Implementation Plan

## Status: approved

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Wizard state | `BookingSessionStore` (signal service) | Single source of truth across wizard steps |
| Idempotency lifecycle | Generated on wizard entry, cleared on terminal response | Prevents duplicates on retry; cleared so new booking gets new key |
| Saga polling | `interval(3000).pipe(take(10), switchMap(...))` | Clean RxJS, automatically stops after max attempts |
| Step navigation | Router steps via `BookingWizardComponent` ngIf/switch | Keeps URL clean: `/booking/wizard` for all steps |
| Conflict handling | Clear key, emit slot-refresh event, route back | Hard requirement — slot must be re-fetched after 409 |

---

## File Map

```
src/app/features/booking-engine/
├── booking-engine.routes.ts
├── booking-session.store.ts         # Signal store for entire wizard state
├── appointment.service.ts           # HTTP calls to /api/appointments
├── booking-wizard/
│   ├── booking-wizard.component.ts  # Container: manages step transitions
│   ├── booking-wizard.component.html
│   ├── step-review/
│   │   ├── step-review.component.ts
│   │   └── step-review.component.html
│   ├── step-confirming/
│   │   ├── step-confirming.component.ts  # Spinner + polling UI
│   │   └── step-confirming.component.html
│   └── step-result/
│       ├── step-result.component.ts      # Success card or error state
│       └── step-result.component.html
└── models/
    ├── slot-context.model.ts
    ├── appointment-request.model.ts
    └── appointment-response.model.ts
```

---

## Implementation Steps

### Step 1: BookingSessionStore

```typescript
@Injectable({ providedIn: 'root' })
export class BookingSessionStore {
  readonly #state = signal<BookingSession>({ ...initialState });

  readonly idempotencyKey = computed(() => this.#state().idempotencyKey);
  readonly slotContext    = computed(() => this.#state().slotContext);
  readonly status        = computed(() => this.#state().status);
  readonly result        = computed(() => this.#state().result);
  readonly errorDetail   = computed(() => this.#state().errorDetail);

  initSession(slot: SlotContext): void {
    const cryption = inject(CryptionService);
    this.#state.set({
      ...initialState,
      idempotencyKey: cryption.generateIdempotencyKey(),
      slotContext: slot,
    });
  }

  setStatus(status: BookingSession['status']): void { ... }
  setResult(r: AppointmentResponse): void { ... }
  setError(e: ProblemDetails): void { ... }
  incrementPollAttempts(): void { ... }
  clearSession(): void { this.#state.set(initialState); }
}
```

### Step 2: AppointmentService

```typescript
@Injectable({ providedIn: 'root' })
export class AppointmentService {
  readonly #http = inject(HttpClient);

  book(req: AppointmentRequest, idempotencyKey: string): Observable<AppointmentResponse> {
    return this.#http.post<AppointmentResponse>('/api/appointments', req, {
      headers: { 'Idempotency-Key': idempotencyKey }
    });
  }

  pollPendingByKey(idempotencyKey: string): Observable<AppointmentResponse> {
    return this.#http.get<AppointmentResponse>(
      `/api/appointments/pending/${idempotencyKey}`
    );
  }
}
```

### Step 3: Saga Polling Logic (in BookingWizardComponent)

```typescript
private startPolling(key: string): void {
  interval(3000).pipe(
    take(10),
    switchMap(() => this.appointmentService.pollPendingByKey(key)),
    takeUntilDestroyed(this.destroyRef),
  ).subscribe({
    next: (res) => { this.store.setResult(res); this.store.setStatus('success'); },
    error: (err) => {
      if (err.status === 409) this.handleConflict();
      else this.store.setStatus('error');
    },
    complete: () => {
      if (this.store.status() === 'polling') {
        // max attempts exceeded
        this.store.setStatus('error');
      }
    }
  });
}
```

### Step 4: StepReview Component

- Display `slotContext()` signal data in a summary card
- Notes textarea bound to signal via `linkedSignal` or two-way binding
- Character counter: `computed(() => notes().length)` / 500
- "Confirm" button calls `wizardComponent.submitBooking()`
- "Cancel" calls `store.clearSession()` and navigates to `/dashboard`

### Step 5: StepConfirming Component

- Reads `status()` signal: `'submitting' | 'polling'`
- Shows appropriate message: "Submitting..." vs "Still processing..."
- Displays animated spinner (shared `SpinnerComponent`)
- No user actions in this step

### Step 6: StepResult Component

- Success path: show appointment confirmation card (ID, date, time, provider)
- "View My Appointments" → navigate to `/dashboard/appointments`
- Error path: show RFC 7807 `detail` or fallback message
- "Try Again" → route back to slot selection (not re-submit)

### Step 7: Guard / Entry Validation

```typescript
export const bookingWizardGuard: CanActivateFn = () => {
  const store = inject(BookingSessionStore);
  const router = inject(Router);
  if (!store.slotContext()) {
    return router.createUrlTree(['/providers']);
  }
  return true;
};
```

---

## Dependencies

- `BookingSessionStore` depends on `CryptionService` (Phase 1.1)
- `AppointmentService` depends on `JwtInterceptor` being registered (Phase 1.3)
- `StepConfirming` uses `SpinnerComponent` from Shared
- `StepResult` uses `ToastService` for conflict notification

---

## Open Questions

1. Does `GET /api/appointments/pending/{key}` exist, or should polling use `GET /api/appointments?idempotencyKey=...`?
2. What HTTP status does a successful poll return — `200` with `status: 'confirmed'` or a `201`?
3. Is there a `Retry-After` header on 503 responses to drive the poll interval dynamically?
