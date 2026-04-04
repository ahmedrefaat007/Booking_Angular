# Patient Dashboard — Specification

## Status: approved

## 1. Goal

Provide authenticated patients with a central hub to manage their profile, view their appointment history, cancel upcoming appointments (with optimistic UI), and track appointment statuses.

---

## 2. User Persona

**Authenticated Patient**
- Lands here after login or after a successful booking
- Wants to see "what appointments do I have coming up?"
- May need to cancel an upcoming appointment
- Can update their profile details and contact info

---

## 3. Screens & Routes

| Route | Component | Notes |
|---|---|---|
| `/dashboard` | `DashboardShellComponent` | Layout shell with sidebar nav |
| `/dashboard/appointments` | `AppointmentHistoryComponent` | Upcoming + past tabs |
| `/dashboard/profile` | `PatientProfileComponent` | View + edit profile |

---

## 4. Acceptance Criteria

### AC-DASH-01: Appointment History
- Call `GET /api/appointments?patientId=me&page=1&pageSize=10`
- Tabs: "Upcoming" (status: confirmed/pending) and "Past" (status: completed/cancelled)
- Each appointment card shows: provider name, specialty, date/time, status badge
- Status badge colors: `confirmed` = green, `pending` = amber, `cancelled` = grey, `completed` = blue
- Pagination via load-more

### AC-DASH-02: Optimistic Cancellation
- "Cancel" button on upcoming appointment card
- **Immediately** update the signal to show `cancelled` state (optimistic)
- Call `DELETE /api/appointments/:id` or `PATCH /api/appointments/:id { status: 'cancelled' }`
- On error: **rollback** the signal to previous state and show error toast
- Cancelled appointments are kept in the list (greyed out) — not removed

### AC-DASH-03: Profile View
- Call `GET /api/patients/me`
- Display: name, email, phone, date of birth, profile photo (avatar fallback if none)

### AC-DASH-04: Profile Edit
- Inline edit mode (not a separate route)
- Editable fields: `firstName`, `lastName`, `phoneNumber`
- Email is read-only (tied to account)
- Submit calls `PATCH /api/patients/me`
- Map RFC 7807 errors to form fields
- Success: show success toast, exit edit mode

### AC-DASH-05: Dashboard Summary Widget
- At-a-glance card on `/dashboard`: "You have X upcoming appointments"
- Next appointment details (soonest upcoming): date, time, provider
- Quick-link to `/providers` to "Book New Appointment"

---

## 5. Data Models

```typescript
// appointment-summary.model.ts
export interface AppointmentSummary {
  id: string;
  providerId: string;
  providerName: string;
  specialty: string;
  dateTime: string;         // ISO 8601
  durationMinutes: number;
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed';
  notes?: string;
}

// patient-profile.model.ts
export interface PatientProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;     // ISO 8601 date
  photoUrl?: string;
}

// update-profile-request.model.ts
export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}
```

---

## 6. Signal State Design

```typescript
// dashboard.store.ts
class DashboardStore {
  appointments  = signal<AppointmentSummary[]>([]);
  profile       = signal<PatientProfile | null>(null);
  isLoading     = signal(false);
  isProfileSaving = signal(false);

  upcomingAppointments = computed(() =>
    this.appointments().filter(a => ['confirmed', 'pending'].includes(a.status))
      .sort((a, b) => a.dateTime.localeCompare(b.dateTime))
  );

  pastAppointments = computed(() =>
    this.appointments().filter(a => ['completed', 'cancelled'].includes(a.status))
  );

  nextAppointment = computed(() => this.upcomingAppointments()[0] ?? null);
}
```

---

## 7. Out of Scope

- Appointment rescheduling
- Document upload (e.g. referral letters)
- Insurance / payment history
- Messaging with providers
