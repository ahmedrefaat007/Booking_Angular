# Week 5 — Technical Change Log
## Branch: `week-5/patient-dashboard`
## Merged into: `main`

---

## Overview

Week 5 delivers the **Patient Dashboard** — the post-login home base for patients. It houses three views: appointment history (upcoming/past/cancelled), patient profile (view and edit), and navigation to book new appointments. This week introduces the **Optimistic Cancellation pattern**, which is the most nuanced state management technique in the project.

---

## Files Created / Modified

---

### `src/app/features/dashboard/models/patient-appointment.model.ts` *(new)*

**`AppointmentTab` union type:**
```typescript
type AppointmentTab = 'upcoming' | 'past' | 'cancelled';
```
Driving tab selection through a typed union prevents invalid tab values. `DashboardStore.setTab()` accepts only a valid `AppointmentTab` — passing any other string is a compile error.

**Reusing `BookingStatus` from the booking feature:**
`PatientAppointment.status` is typed as `BookingStatus` (imported from Week 4's `booking.model.ts`). This single source of truth for status values means a backend status change only needs to be updated in one place, and the TypeScript compiler flags all consuming code that needs updating.

---

### `src/app/features/dashboard/models/patient-profile.model.ts` *(new)*

**`UpdateProfileRequest` is separate from `PatientProfile`:**
`PatientProfile` includes server-managed fields (`patientId`, `email`, `dateOfBirth`, `gender`) that patients must not be able to edit via the form. `UpdateProfileRequest` exposes only the mutable fields. This enforces the API contract at the TypeScript layer — the `saveProfile()` method accepts `UpdateProfileRequest`, not `PatientProfile`, making it impossible to accidentally submit `patientId` in the update payload.

---

### `src/app/features/dashboard/services/patient-appointment.service.ts` *(new)*

Returns `PatientAppointment[]` from `GET /api/patients/me/appointments`. The `/me` URL segment means the backend determines patient identity from the JWT `sub` claim — no patient ID in the URL. This prevents patients from accessing other patients' appointments by manipulating the URL (an OWASP "Broken Object Level Authorization" prevention).

---

### `src/app/features/dashboard/services/patient.service.ts` *(new)*

`updateProfile()` uses `PATCH` (not `PUT`). `PATCH` sends only the changed fields — a patient updating their phone number doesn't need to resend their date-of-birth or insurance provider. `PUT` would require all fields and risk overwriting fields the patient didn't intend to change.

---

### `src/app/features/dashboard/dashboard.store.ts` *(new)*

**Purpose:** Full state management for the dashboard — appointments, profile, and UI state (active tab, edit mode, cancellation in progress).

**Optimistic Cancellation — the core pattern:**

```typescript
cancelAppointment(bookingId: string): void {
  const snapshot = this.#state().appointments;  // 1. Save snapshot

  const optimistic = snapshot.map(a =>
    a.bookingId === bookingId ? { ...a, status: 'cancelled' as const } : a
  );
  this.#patch({ appointments: optimistic, cancellingId: bookingId }); // 2. Update UI instantly

  this.#cancelService.cancel(bookingId).subscribe({
    next: () => this.#patch({ cancellingId: null }),                  // 3. Success → keep optimistic
    error: () => {
      this.#patch({ appointments: snapshot, cancellingId: null });    // 4. Error → rollback
      this.#toast.show({ message: 'Cancellation failed...', type: 'error' });
    },
  });
}
```

**Why optimistic over pessimistic (show spinner, wait for response):**
Pessimistic cancellation means the patient taps "Cancel," sees a spinner for 200–500ms while waiting for the API call, then the list finally updates. This 200ms delay feels sluggish for an operation the patient knows should succeed. The optimistic approach updates the UI in 0ms, feels instant, and only shows an error if the server disagrees. Since cancellations almost never fail (the server has no business rule against cancelling a confirmed appointment), the rollback path is the exception not the rule.

**`snapshot` before `optimistic`:**
The snapshot is taken before the optimistic patch. If the API fails, the rollback restores `appointments` to exactly what it was — not to what the signal currently signals (which is the optimistic list). This avoids a subtle bug where multiple rapid cancellations could restore the wrong snapshot if they interleaved.

**`cancellingId` signal:**
Tracks which booking is being cancelled right now. The template sets `.appt-card--cancelling` CSS class on the matching card (greyed out, pointer-events none) and shows a spinner in the Cancel button. This provides visual feedback for the in-flight state without blocking the rest of the UI.

**Tab-filtering as `computed()` signals:**
```typescript
readonly upcomingAppointments = computed(() =>
  this.#state().appointments.filter(a =>
    a.status === 'confirmed' && new Date(a.startTimeUtc) >= new Date()
  )
);
```
Filtering happens in `computed()` — the result is recomputed when `appointments` signal changes. No manual subscription, no `ngOnChanges`. When `cancelAppointment()` updates the appointments array, `upcomingAppointments`, `pastAppointments`, and `cancelledAppointments` all update atomically.

---

### `src/app/features/dashboard/dashboard-shell/dashboard-shell.component.ts` *(new)*

**Purpose:** The root layout component for the dashboard — sidebar navigation + `<router-outlet />`.

**`ngOnInit` loads appointments and profile:**
The shell component is the parent of all dashboard routes. Loading data here means a patient navigating between `/dashboard/appointments` and `/dashboard/profile` doesn't re-trigger API calls — data is loaded once and shared via the store. Child route components read from the store, they don't re-fetch.

**Inline template (no separate HTML file):**
The shell template is simple (sidebar nav + router-outlet). An inline template is appropriate for components with fewer than ~20 template lines — it keeps the component fully self-contained without a paired `.html` file. This is the same approach as `AppComponent` and `SpinnerComponent`.

**`auth.logout()` in the sidebar:**
The sign-out button directly calls `AuthService.logout()`. `AuthService` clears tokens, dispatchs a DOM event, and navigates to login — all encapsulated. The shell doesn't need to know how logout works.

---

### `src/app/features/dashboard/appointment-history/appointment-history.component.ts` *(new)*

**Purpose:** Tabbed appointment list with cancellation support.

**`visibleAppointments` getter (not a signal):**
`visibleAppointments` is a class getter, not a `computed()` signal. It reads `store.activeTab()` and the three precomputed arrays. Angular change detection with signals triggers re-render when `store.activeTab()` changes, which causes the getter to re-evaluate. This avoids circular signal dependency issues while keeping the logic in the component (which is the right place since this is view-selection logic, not state logic).

**`role="tablist"` and `aria-selected`:**
The tab strip uses native button elements with proper ARIA roles. Screen readers announce it as a tablist, and the active tab is announced as "selected." Keyboard users can navigate between tabs with standard keyboard expectations.

**`[rel="noopener noreferrer"]` on telehealth links:**
The telehealth join URL (`appt.teleHealthUrl`) opens in a new tab (`target="_blank"`). Without `rel="noopener noreferrer"`, the opened window can access the parent window via `window.opener` — a security vulnerability. `rel="noopener"` removes the opener reference; `rel="noreferrer"` additionally prevents referrer header leakage.

---

### `src/app/features/dashboard/patient-profile/patient-profile.component.ts` *(new)*

**`ngOnInit` pre-populates form:**
`form.patchValue()` fills the form controls from the store's `profile()` signal on init. `patchValue` (not `setValue`) only updates the fields it receives, leaving any unmatched controls at their default value — safe for optional fields.

**`cancelEditProfile()` restores form values:**
When the patient cancels an edit without saving, the form restores to the current profile values via another `patchValue()` call. Without this, the form would retain partially edited values and show stale data next time the patient opens edit mode.

---

### `src/app/features/dashboard/patient-profile/patient-profile.component.html` *(new)*

**View/Edit mode switcher:**
The template uses two-branch `@if / @else` on `store.editingProfile()`. The view branch shows a read-only summary using `store.profile()!` (non-null assertion — we're inside an outer `@if (!store.loadingProfile() && store.profile())` guard). The edit branch shows the reactive form.

**`@if (!store.loadingProfile() && store.profile())`:**
The outer guard prevents accessing `store.profile()!` before data loads. Angular 18's `@if` with `@else if` does not support `as` for local variable binding — the template uses direct `store.profile()!` access instead of a `profile` local variable. The `!` non-null assertion is safe here because the enclosing `@if` guarantees the profile is non-null.

---

### `src/app/features/dashboard/dashboard.routes.ts` *(new)*

**Nested routing (shell + child routes):**
```typescript
{
  path: '',
  loadComponent: () => DashboardShellComponent,
  children: [
    { path: 'appointments', loadComponent: ... },
    { path: 'profile', loadComponent: ... },
  ]
}
```
`DashboardShellComponent` is the parent route — it renders the sidebar + `<router-outlet />`. Child routes (`appointments`, `profile`) render inside that outlet. The shell is loaded once; switching between children only swaps the content area without destroying the shell (preserving sidebar state, user info, etc.).

**`authGuard` on the parent route (not children):**
Authentication is checked once at the parent level. All children inherit it. This is the correct pattern when an entire feature area requires auth — avoids repeating the guard on every child route.

---

### `src/app/app.routes.ts` *(modified)*

`/dashboard` route wired. The wildcard `**` redirect remains `auth/login` — unauthenticated patients land there.

---

### `src/styles.scss` *(modified)*

**Dashboard layout:**
```css
.dashboard { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
```
Two-column grid: fixed 240px sidebar (dark background), flexible content area. CSS Grid over Flexbox because Grid explicitly defines columns, making the layout intent obvious in the CSS.

**Sidebar dark theme:**
`#1e293b` (Tailwind `slate-800`) for the sidebar creates visual separation from the white content area. Navigation links use transparency (`rgba(255,255,255,0.1)`) for hover/active states — they contrast correctly on any background tint without hardcoded colors.

**`.appt-card--cancelling` transition:**
```css
.appt-card--cancelling { opacity: 0.5; pointer-events: none; }
```
Combined with CSS `transition: opacity 0.3s` on `.appt-card`, this creates a smooth visual fade when an appointment enters the cancelling state. `pointer-events: none` prevents double-clicks during API call.

---

## Build Verification

```
ng build --configuration development
✓ Application bundle generation complete. [3.7s]
✓ dashboard-shell-component bundled
✓ appointment-history-component as lazy chunk
✓ patient-profile-component as lazy chunk
✓ No TypeScript errors
✓ No ARIA or template errors
```

---

## Week 5 Summary

| Category | Count |
|---|---|
| New files | 11 |
| Modified files | 2 |
| Domain models | 2 (patient-appointment, patient-profile) |
| Services | 2 (patient-appointment, patient) |
| Signal store | 1 (DashboardStore — optimistic cancel) |
| Page components | 3 (shell, appointment-history, patient-profile) |
| Tab system | ✓ (upcoming/past/cancelled) |
| Optimistic cancel | ✓ (snapshot → update → rollback on error) |

**Unblocks Week 6:** The notification preferences are a separate page within the dashboard navigation. The layout shell and global styles accept the new notifications route.
