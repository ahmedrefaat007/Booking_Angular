# Week 6 — Notifications & Polish

**Branch**: `week-6/notifications-polish`  
**Merged into**: `main`  
**Files changed**: 10 new, 3 updated

---

## Why this week exists

The previous five weeks built every booking flow — auth, discovery, booking, and the patient dashboard. Week 6 closes the loop: users need to _know_ what happened to their appointments (system pushes) and control _how_ they are contacted. Without notifications, confirmed and cancelled states are silent from the user's perspective. This week introduces a real-time-ready notification panel, debounced preference management, and a live unread badge wired into the sidebar — the final feature completing the HealthBooking SPA.

---

## File inventory

### `src/app/features/notifications/models/notification.model.ts`

**Purpose**: The single source of truth for all notification-related types.

**Why these shapes**:
- `Notification.type` is a discriminated union (`'appointment_reminder' | 'appointment_confirmed' | 'appointment_cancelled' | 'system'`) rather than a plain `string` so the template and store both get exhaustive-check benefits from TypeScript's control-flow narrowing.
- `relatedBookingId?: string` is optional because system-level notifications have no associated booking; making it required would force null guards everywhere the field is unnecessary.
- `NotificationPreferences` exactly mirrors the server DTO from `GET /api/notifications/preferences`, so the response can be assigned without a mapping layer.
- `UpdatePreferencesRequest = Partial<NotificationPreferences>` follows the API contract for `PATCH` endpoints — only send what changed. Using a type alias (not a separate interface) keeps it DRY: any extension to `NotificationPreferences` is automatically reflected.

---

### `src/app/features/notifications/services/notification.service.ts`

**Purpose**: Thin HTTP adapter between the Angular DI tree and the Notifications microservice.

**Why these decisions**:
- `providedIn: 'root'` — notifications are consumed by both the dashboard shell (badge) and the dedicated history page; a root-scoped service avoids duplicated HTTP state across lazy bundles.
- `readonly #base` with private class fields (ES2022 `#`) follows the _encapsulate your constants_ rule — the base URL is an implementation detail of this service, not part of its public surface.
- `markAllRead()` is a separate method from `markRead(id)`. The server exposes a batch endpoint (`POST /mark-all-read`) that is O(1) at the API Gateway level versus N individual PATCH calls.
- `updatePreferences()` uses `PATCH` (not `PUT`) because the client sends only changed fields. This is idiomatic HTTP semantics and prevents accidental overwrites when two tabs are open.

---

### `src/app/features/notifications/notification.store.ts`

**Purpose**: Signal-based state atom for all notification data. Implements optimistic mutation with rollback.

**Why this pattern**:
- `#state = signal<NotificationState>(INITIAL_STATE)` — single atom pattern (same as all other stores in the project). Angular's reactive graph recomputes only the `computed()` signals downwind of a change — no manual `markForCheck()` calls.
- **Optimistic read**: `markRead()` and `markAllRead()` update the UI in O(1) before the network round-trip completes. If the server returns an error, `snapshot` is restored. This is the same rollback strategy used in `DashboardStore.cancelAppointment()` (Week 5), and it makes the app feel instantaneous.
- `unreadCount = computed(() => ...)` — this is a _derived_ value synthesized from `notifications[]`. Storing `unreadCount` as a separate state field would require keeping it in sync manually (a common source of bugs). The `computed()` approach is always consistent by construction and re-evaluates only when `notifications` signal changes.
- `loadingPreferences` is a separate flag from `loading` because the history list and the preferences panel are rendered on different routes; mixing them into one flag would cause both spinners to appear when only one request is in flight.
- `savePreferences(req: UpdatePreferencesRequest)` takes a partial object — the store does not know which fields changed; the component decides that boundary.

---

### `src/app/features/notifications/notification-history/notification-history.component.ts`

**Purpose**: Full-page list of all notifications with inline mark-read interaction.

**Why these decisions**:
- `@for (notif of store.notifications(); track notif.id)` — Angular's new control-flow syntax requires `track` to identify items for DOM reconciliation. Using `notif.id` (UUID) is the correct key; using `$index` would re-render the entire list on every optimistic update.
- Click on the `<li>` calls `store.markRead(notif.id)`. The optimistic update inside the store flips `isRead: true` immediately, so the CSS class `.notif-card--unread` is removed in the same event loop tick — zero perceptible latency.
- `$event.stopPropagation()` on the "View booking →" link prevents the parent `li` click handler from also firing `markRead()` — important because navigating away already removes the visual notification badge from context.
- `OnInit` triggers `store.loadNotifications()`. The store guards against double-load by checking `loading` state, so navigating back to this page does not re-fetch unless explicitly needed.

---

### `src/app/features/notifications/notification-preferences/notification-preferences.component.ts`

**Purpose**: Preference toggles with debounced auto-save — no explicit "Save" button.

**Why debounce instead of a save button**:
- Toggle controls are binary (on/off) or a select dropdown; there is no intermediate "dirty" state a user needs to review. Debouncing by 500 ms covers rapid toggling (e.g., user accidentally clicks twice) without hammering the API.
- `Subject<UpdatePreferencesRequest>` + `debounceTime(500)` is idiomatic RxJS for this pattern. Using `setTimeout` directly would require manual cleanup and does not compose well.
- `OnDestroy` unsubscribes via `this.#sub.unsubscribe()` — essential because leaving the route before the debounce timer fires would cause a dangling subscription referencing a destroyed component.
- `[ngModel]` reads from `store.preferences()!` (non-null assertion safe because the `@else if (store.preferences())` guard ensures the form only renders when preferences are non-null). `(ngModelChange)` emits the delta to `#changes$` rather than writing directly to the store — this separates _intent_ (user action) from _effect_ (HTTP call), making the debounce logic easy to reason about.
- `FormsModule` is imported in the `imports[]` array because the component is standalone — no parent module provides it.

---

### `src/app/features/notifications/notifications.routes.ts`

**Purpose**: Lazy route tree for the notifications feature.

**Why canActivate on the parent route object**:
- Both child routes (`/notifications/history`, `/notifications/preferences`) require authentication. Placing `canActivate: [authGuard]` on the parent route applies the guard to all children simultaneously — avoiding repetition and reducing the risk of accidentally adding an unguarded child route in the future.
- `redirectTo: 'history'` on the empty path means typing `/notifications` in the address bar takes the user to the most useful page (the inbox) rather than a blank view.
- Both children use `loadComponent` (not `loadChildren`) because each page is a single component, not a nested router tree. `loadComponent` generates a smaller lazy bundle than a feature route module.

---

### `src/app/app.routes.ts` (updated)

**Change**: Replaced the commented-out `// { path: 'notifications', ... }` placeholder with the live route.

**Why no `canActivate` at this level**: The `authGuard` is applied inside `NOTIFICATION_ROUTES` at the parent route level, so the top-level entry point delegates entirely to the feature module. This is the same pattern used by the dashboard route — concerns stay within the feature.

---

### `src/app/features/dashboard/dashboard-shell/dashboard-shell.component.ts` (updated)

**Changes**:
1. Added `import { NotificationStore }` — injected as `notifStore`.
2. Added **Notifications** and **Notif. Settings** nav links with a live unread badge.
3. `ngOnInit` now calls `notifStore.loadNotifications()` alongside the existing dashboard loads.

**Why inject `NotificationStore` into the shell**:
- The sidebar badge (`<span class="badge badge--danger">{{ notifStore.unreadCount() }}</span>`) needs `unreadCount` to be available _on every dashboard page_, not just when the user visits `/notifications/history`. The shell is the only component that is always mounted while the user is in the dashboard area.
- Loading notifications in `ngOnInit` primes the store in the background while the user reads their appointment list — no perceived latency when they later click the Notifications link.
- `NotificationStore.loadNotifications()` is idempotent: if the user navigates away and back, the store already has data and the loading spinner does not flash again.

---

### `src/styles.scss` (updated)

**New rules added**:

| Class | Purpose |
|---|---|
| `.badge`, `.badge--danger` | Reusable pill badge (red for unread count). Positioned inline via `display: inline-flex` to sit naturally inside `<a>` elements. |
| `.dashboard__nav-link--notif` | Flex row to align the notification link text and the badge on the same baseline. |
| `.notif-history` + children | Page-level layout for the notification list — max-width constrained to 720px for readability. |
| `.notif-card` + modifiers | Card-per-notification with `.notif-card--unread` adding a left blue border and a subtle tinted background. Unread dot `.notif-card__badge` is absolutely positioned top-right to match the common Gmail/Outlook inbox convention. |
| `.notif-prefs` + children | Preferences page container. |
| `.toggle-row` | Flex row pairing a label with a toggle input — avoids rewriting this layout pattern for every preference field. |
| `.toggle` | Pure CSS animated toggle switch using `::after` pseudo-element. No JavaScript or third-party library required. The `appearance: none` reset is required cross-browser to replace the native checkbox with the custom style. |
| `.select` | Minimal styled `<select>` for the reminder-hours dropdown. |

---

## Architecture rationale (Week 6 holistic view)

```
NotificationService (HTTP)
        │
        ▼
NotificationStore (Signal atom)
   ├── unreadCount (computed)  ──► DashboardShellComponent sidebar badge
   ├── notifications (computed) ──► NotificationHistoryComponent list
   └── preferences (computed)  ──► NotificationPreferencesComponent form
```

The store is the single source of truth. Both the sidebar badge and the full notification page read from the _same_ computed signal (`unreadCount`). When the user marks a notification as read anywhere in the app, the badge updates in real time without any manual event emission — Angular's reactive graph propagates the change automatically.

The debounced preferences flow:
```
User toggles input
      │
      ▼
(ngModelChange) → Subject#changes$
                       │ debounceTime(500)
                       ▼
               NotificationStore.savePreferences()
                       │
                       ▼
                NotificationService.updatePreferences() → PATCH /api/notifications/preferences
```

---

## Best-practice checklist

| Practice | Implementation |
|---|---|
| Signal-first state | `#state = signal<NotificationState>({})` — no BehaviorSubject or NgRx |
| Optimistic mutations with rollback | `snapshot → optimistic patch → rollback on error` in `markRead()` / `markAllRead()` |
| `track` in `@for` | `track notif.id` prevents unnecessary DOM destruction |
| `canActivate` on parent route | Guards the entire notifications tree without repeating per-child |
| `debounceTime(500)` for auto-save | Prevents per-keystroke/per-click HTTP requests |
| `OnDestroy` subscription cleanup | `this.#sub.unsubscribe()` in preferences component |
| CSS custom toggle, no third-party | Pure CSS `::after` approach — zero bundle overhead |
| Private class fields `#` | All service/store internals are `#`-private — not accessible outside the class |
| Standalone components + `loadComponent` | Each page is an independently lazy-loaded chunk |
| Type-safe partial updates | `UpdatePreferencesRequest = Partial<NotificationPreferences>` aligns with PATCH semantics |
