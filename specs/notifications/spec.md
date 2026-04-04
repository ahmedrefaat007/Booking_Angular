# Notifications — Specification

## Status: approved

## 1. Goal

Provide patients with in-app toast notifications and allow management of notification preferences (email/SMS) for appointment confirmations, reminders, and cancellations.

---

## 2. Acceptance Criteria

### AC-NOTIF-01: In-App Toast System
- Global `ToastService` with a `toasts = signal<Toast[]>([])` queue
- Toast types: `success`, `error`, `warning`, `info`, `conflict`, `saga-pending`
- Toasts auto-dismiss after: success/info = 4s, error/warning = 6s, conflict/saga = manual dismiss
- Max 3 toasts visible simultaneously (oldest auto-dismissed if exceeded)
- `ToastContainerComponent` renders in `AppComponent` layout (z-index overlay)

### AC-NOTIF-02: Notification Preferences
- `GET /api/notifications/preferences` → load current settings
- Toggle: email reminders, SMS reminders, email confirmations, SMS cancellation alerts
- `PATCH /api/notifications/preferences` on toggle change (debounced 800ms)
- Success confirmed by green border flash on toggled item (no toast needed)

### AC-NOTIF-03: Notification History (Read-only)
- `GET /api/notifications/history?page=1&pageSize=20`
- Read-only list: notification type, message, sent date, channel (email/SMS)
- No actions — informational only

---

## 5. Data Models

```typescript
export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info' | 'conflict' | 'saga-pending';
  message: string;
  autoDismissMs?: number;
}

export interface NotificationPreferences {
  emailReminders: boolean;
  smsReminders: boolean;
  emailConfirmations: boolean;
  smsCancellations: boolean;
}
```

---

## 6. Out of Scope

- Push notifications (browser/mobile)
- In-app notification inbox / unread badge
- Notification scheduling configuration
