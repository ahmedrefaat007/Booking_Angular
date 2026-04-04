# Patient Dashboard — Implementation Plan

## Status: approved

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Optimistic updates | Update signal immediately, rollback on error | Best UX — cancellation feels instant |
| Profile edit | Inline mode via `isEditing = signal(false)` | Avoids navigation; simpler state |
| Appointment state | `DashboardStore` signals | Avoids prop drilling across dashboard shell |
| Rollback strategy | Snapshot `previous = appointments()`, restore on error | Simplest safe rollback without Immer |

---

## File Map

```
src/app/features/patient-dashboard/
├── patient-dashboard.routes.ts
├── dashboard.store.ts               # Signal store: appointments + profile
├── appointment.service.ts           # GET/PATCH/DELETE /api/appointments
├── patient.service.ts               # GET/PATCH /api/patients/me
├── dashboard-shell/
│   ├── dashboard-shell.component.ts  # Layout + sidebar nav
│   └── dashboard-shell.component.html
├── appointment-history/
│   ├── appointment-history.component.ts
│   └── appointment-history.component.html
├── patient-profile/
│   ├── patient-profile.component.ts
│   └── patient-profile.component.html
└── components/
    ├── appointment-card/
    │   ├── appointment-card.component.ts   # standalone, required inputs
    │   └── appointment-card.component.html
    └── summary-widget/
        ├── summary-widget.component.ts     # "X upcoming" at-a-glance
        └── summary-widget.component.html
```

---

## Implementation Steps

### Step 1: Services

**`appointment.service.ts`** (dashboard-scoped, separate from `AppointmentService` in booking-engine)
```typescript
@Injectable({ providedIn: 'root' })
export class PatientAppointmentService {
  readonly #http = inject(HttpClient);

  getMyAppointments(page = 1, pageSize = 10): Observable<AppointmentSummary[]> {
    return this.#http.get<AppointmentSummary[]>('/api/appointments', {
      params: { patientId: 'me', page, pageSize }
    });
  }

  cancel(id: string): Observable<void> {
    return this.#http.patch<void>(`/api/appointments/${id}`, { status: 'cancelled' });
  }
}
```

**`patient.service.ts`**
```typescript
getMyProfile(): Observable<PatientProfile> {
  return this.#http.get<PatientProfile>('/api/patients/me');
}
updateMyProfile(req: UpdateProfileRequest): Observable<PatientProfile> {
  return this.#http.patch<PatientProfile>('/api/patients/me', req);
}
```

### Step 2: DashboardStore

```typescript
@Injectable({ providedIn: 'root' })
export class DashboardStore {
  readonly #apptService = inject(PatientAppointmentService);
  readonly #patientService = inject(PatientService);

  appointments = signal<AppointmentSummary[]>([]);
  profile = signal<PatientProfile | null>(null);
  isLoading = signal(false);
  isProfileSaving = signal(false);

  upcomingAppointments = computed(() => ...);
  pastAppointments = computed(() => ...);
  nextAppointment = computed(() => ...);

  loadAppointments(): void { ... }
  loadProfile(): void { ... }

  cancelAppointment(id: string): void {
    // 1. Snapshot
    const previous = this.appointments();
    // 2. Optimistic update
    this.appointments.update(list =>
      list.map(a => a.id === id ? { ...a, status: 'cancelled' } : a)
    );
    // 3. API call
    this.#apptService.cancel(id).subscribe({
      error: () => {
        // 4. Rollback
        this.appointments.set(previous);
        inject(ToastService).show({ type: 'error', message: 'Failed to cancel appointment.' });
      }
    });
  }

  saveProfile(req: UpdateProfileRequest): Observable<void> { ... }
}
```

### Step 3: AppointmentHistoryComponent

- Two tab signals: `activeTab = signal<'upcoming' | 'past'>('upcoming')`
- `@if (activeTab() === 'upcoming')` renders `store.upcomingAppointments()`
- `@for (a of visible(); track a.id)` renders `<app-appointment-card>`
- Load-More pagination: append to `appointments` signal

### Step 4: AppointmentCardComponent

- `appointment = input.required<AppointmentSummary>()`
- Status badge CSS class derived from `appointment().status`
- Cancel button: only shown for `status === 'confirmed' | 'pending'`
- Cancel click → emits `cancelled = output<string>()` upward OR directly calls `store.cancelAppointment(id)`

### Step 5: PatientProfileComponent

- `isEditing = signal(false)`
- `@if (!isEditing())`: display mode (read-only values + "Edit" button)
- `@if (isEditing())`: form mode with save/cancel buttons
- Form: `firstName`, `lastName`, `phoneNumber` (Reactive form)
- On save: `store.saveProfile(req).subscribe(...)`, show success toast, `isEditing.set(false)`
- Map RFC 7807 errors to form controls on error

### Step 6: SummaryWidget

- Small card: "You have 3 upcoming appointments"
- If `nextAppointment()` exists: show date, time, provider name
- "Book New Appointment" button → `[routerLink]="['/providers']"`

---

## Dependencies

- `DashboardStore` is populated on `DashboardShellComponent` init
- `ToastService` (shared) for success/error feedback
- `AvatarComponent` (shared) for profile photo with fallback initials

---

## Open Questions

1. Does `PATCH /api/appointments/:id` accept `{ status: 'cancelled' }` or is there a dedicated `DELETE` endpoint?
2. Is the appointment history endpoint paginated with a total count in response?
3. Can a patient cancel within any timeframe or is there a cancellation window (e.g. 24hr)?
