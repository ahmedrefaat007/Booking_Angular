# Notifications — Tasks

## Status: approved

## Progress: 0/10 tasks

---

### Phase 4.1 — Toast System (Core — needed by all phases)

- [ ] Create `Toast` interface and `ToastService` — `toasts = signal<Toast[]>([])`, `show(toast)`, `dismiss(id)`
- [ ] Implement auto-dismiss logic in `show()` using `setTimeout` (clear on dismiss)
- [ ] Create `ToastContainerComponent` (standalone) — renders `@for (t of toastService.toasts(); track t.id)`
- [ ] Create `ToastItemComponent` — type-based CSS classes, close button, animated appearance
- [ ] Add `<app-toast-container />` to `AppComponent` template

### Phase 4.2 — Notification Preferences

- [ ] Create `NotificationPreferences` interface and `NotificationService` with `getPreferences()` and `updatePreferences(req)`
- [ ] Create `NotificationPreferencesComponent` — toggle switches for each preference, debounced PATCH on change
- [ ] Add preference route to `/dashboard/notifications/preferences`

### Phase 4.3 — Notification History

- [ ] Create `NotificationHistoryComponent` — paginated read-only list of sent notifications
- [ ] Create `notifications.routes.ts`, register under `/dashboard/notifications`
