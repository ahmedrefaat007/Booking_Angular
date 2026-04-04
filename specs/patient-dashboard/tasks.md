# Patient Dashboard — Tasks

## Status: approved

## Progress: 0/17 tasks

---

### Phase 4.1 — Models & Services

- [ ] Create `AppointmentSummary`, `PatientProfile`, `UpdateProfileRequest` interfaces under `patient-dashboard/models/`
- [ ] Implement `PatientAppointmentService` with `getMyAppointments(page, pageSize)` and `cancel(id)`
- [ ] Implement `PatientService` with `getMyProfile()` and `updateMyProfile(req)`

### Phase 4.2 — DashboardStore

- [ ] Scaffold `DashboardStore` with `appointments`, `profile`, `isLoading`, `isProfileSaving` signals
- [ ] Implement `upcomingAppointments`, `pastAppointments`, `nextAppointment` computed signals
- [ ] Implement `loadAppointments()` and `loadProfile()` methods
- [ ] Implement `cancelAppointment(id)` with optimistic update + rollback pattern
- [ ] Implement `saveProfile(req): Observable<void>` with `isProfileSaving` signal management

### Phase 4.3 — Dashboard Shell

- [ ] Create `DashboardShellComponent` (standalone) with sidebar nav links: Overview, Appointments, Profile
- [ ] On init: call `store.loadAppointments()` and `store.loadProfile()`
- [ ] Add `<router-outlet>` for child routes

### Phase 4.4 — Appointment History

- [ ] Create `AppointmentHistoryComponent` with `activeTab = signal<'upcoming'|'past'>('upcoming')`
- [ ] Render `store.upcomingAppointments()` and `store.pastAppointments()` in respective tab panes
- [ ] Create `AppointmentCardComponent` — `input.required<AppointmentSummary>()`, status badge, cancel button for active appointments
- [ ] Wire cancel action: call `store.cancelAppointment(id)` on confirm
- [ ] Implement load-more pagination calling `store.appendAppointments()`

### Phase 4.5 — Patient Profile

- [ ] Create `PatientProfileComponent` with `isEditing = signal(false)` toggle
- [ ] Implement display mode: show avatar, name, email (read-only), phone
- [ ] Implement edit mode: reactive form for `firstName`, `lastName`, `phoneNumber`
- [ ] On save: call `store.saveProfile()`, map RFC 7807 errors to controls, show toast on success/failure

### Phase 4.6 — Summary + Routing

- [ ] Create `SummaryWidgetComponent` — upcoming count + `nextAppointment()` signal data + "Book New" link
- [ ] Create `patient-dashboard.routes.ts` with `/dashboard`, `/dashboard/appointments`, `/dashboard/profile`
- [ ] Register in `app.routes.ts` with `authGuard`, redirect `/` to `/dashboard`
