# Booking Engine — Specification

## Status: approved

## 1. Goal

Provide a robust, idempotent **multi-step Booking Wizard** that allows authenticated patients to select a provider, choose a time slot, confirm details, and submit an appointment — with guaranteed protection against double-booking during network failures or retries, and clear UX for saga-based async processing.

---

## 2. User Persona

**Authenticated Patient**
- Has browsed slots (from Slot Discovery feature)
- Proceeds to a 3-step wizard: Review → Confirm → Success/Error
- May be on a slow mobile connection; network retries must not create duplicate bookings

---

## 3. Booking Wizard Flow

```
Step 1: Review Appointment
  → Display: Provider name, specialty, slot date/time, duration, location
  → CTA: "Confirm Booking"

Step 2: Confirming (in-flight)
  → Show saga-aware loading spinner
  → POST /api/appointments (with Idempotency-Key header)
  → On 503: "Still processing..." (poll /api/appointments/status/{idempotencyKey})
  → On 409: "This slot was just taken" → route back to slot selection

Step 3: Success / Failure
  → 201 Created: Show confirmation card with appointment ID
  → Terminal error: Show RFC 7807 error message + "Try Again" button
```

---

## 4. Acceptance Criteria

### AC-BOOK-01: Idempotency-Key Generation
- When the patient enters the wizard, `CryptionService.generateIdempotencyKey()` is called **once**
- The key is stored in the `BookingSessionStore` signal
- The same key is sent on every retry of the same booking attempt
- Key is cleared **only** after: `201 Created` OR terminal `409 Conflict`

### AC-BOOK-02: Appointment Submission
- `POST /api/appointments` with body: `{ providerId, slotId, notes? }`
- Headers: `Idempotency-Key: <uuid>`, `Content-Type: application/json`
- On `201`: navigate to Step 3 (Success), show appointment details
- On `409`: show conflict message, navigate back to slot selection, clear idempotency key
- On `503`: enter polling mode (see AC-BOOK-03)
- On `400` (validation): map RFC 7807 errors to wizard form fields

### AC-BOOK-03: Saga Polling (503 Handling)
- If `POST /api/appointments` returns `503`, begin polling `GET /api/appointments/pending/{idempotencyKey}`
- Poll interval: 3 seconds, max attempts: 10
- If poll returns `201`-equivalent: show success
- If poll returns `409`: show conflict, go back to slots
- If max attempts exceeded: show "Request timed out — please check your appointments" message

### AC-BOOK-04: Slot Context Passing
- The wizard receives `SlotContext` (slotId, providerId, date, time, providerName) via router state or a `BookingSessionStore` signal
- If `SlotContext` is missing on wizard entry (direct URL navigation), redirect to `/providers`

### AC-BOOK-05: Notes Field
- Optional free-text notes field (max 500 chars) visible on Step 1
- Character count shown live via a signal-computed value

### AC-BOOK-06: Cancellation Before Submission
- "Cancel" button at any step clears `BookingSessionStore` and navigates to `/dashboard`
- No API call is made for pre-submission cancellation

---

## 5. Data Models

```typescript
// slot-context.model.ts
export interface SlotContext {
  slotId: string;
  providerId: string;
  providerName: string;
  specialty: string;
  date: string;          // ISO 8601 date
  time: string;          // HH:mm
  durationMinutes: number;
  location: string;
}

// appointment-request.model.ts
export interface AppointmentRequest {
  providerId: string;
  slotId: string;
  notes?: string;
}

// appointment-response.model.ts
export interface AppointmentResponse {
  appointmentId: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  providerId: string;
  slotId: string;
  dateTime: string;
  notes?: string;
}
```

---

## 6. BookingSessionStore (Signal-based)

```typescript
// booking-session.store.ts (injectable signal store)
interface BookingSession {
  idempotencyKey: string | null;
  slotContext: SlotContext | null;
  notes: string;
  status: 'idle' | 'submitting' | 'polling' | 'success' | 'conflict' | 'error';
  result: AppointmentResponse | null;
  errorDetail: ProblemDetails | null;
  pollAttempts: number;
}
```

---

## 7. Out of Scope

- Payment processing
- Multi-provider booking in a single session
- Rescheduling (separate feature)
- Group bookings
