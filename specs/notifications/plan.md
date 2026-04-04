# Notifications — Implementation Plan

## Status: approved

## File Map

```
src/app/core/
└── services/
    └── toast.service.ts              # Global signal-based toast queue

src/app/shared/components/
├── toast/
│   ├── toast-container.component.ts  # Renders all active toasts
│   └── toast-item.component.ts       # Single toast with type styles + dismiss

src/app/features/notifications/
├── notifications.routes.ts
├── notification.service.ts           # GET/PATCH preferences + history
├── notification-preferences/
│   ├── notification-preferences.component.ts
│   └── notification-preferences.component.html
└── notification-history/
    ├── notification-history.component.ts
    └── notification-history.component.html
```

## Key Implementation Notes

- `ToastService` is `providedIn: 'root'` — injected by any component or interceptor
- `ToastContainerComponent` placed once in `AppComponent` template
- Preference toggles use `toObservable(pref).pipe(debounceTime(800))` to batch PATCH calls
- History list uses load-more pagination (same pattern as appointments)
