# Slot Discovery — Implementation Plan

## Status: approved

## Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| State | `SlotDiscoveryStore` (signal service) | Read-heavy; signals provide instant derived state |
| Auto-refresh | `interval(30000)` + `takeUntilDestroyed()` | Redis cache TTL is 30s; keep UI in sync |
| Search debounce | `toObservable(searchInput).pipe(debounceTime(400))` | Avoids hammering API on each keystroke |
| Pagination | Load-more (append) model | Mobile-friendly; avoids full list re-render |
| Slot conflict refresh | Event from `ErrorInterceptor` via `SlotRefreshService` | Decoupled; interceptor signals slot refresh needed |

---

## File Map

```
src/app/features/slot-discovery/
├── slot-discovery.routes.ts
├── slot-discovery.store.ts          # Master signal store
├── provider.service.ts              # GET /api/providers
├── slot.service.ts                  # GET /api/slots
├── provider-search/
│   ├── provider-search.component.ts
│   └── provider-search.component.html
├── provider-detail/
│   ├── provider-detail.component.ts
│   └── provider-detail.component.html
└── components/
    ├── provider-card/
    │   ├── provider-card.component.ts   # Standalone, required inputs
    │   └── provider-card.component.html
    ├── slot-calendar/
    │   ├── slot-calendar.component.ts   # Grouped slot grid
    │   └── slot-calendar.component.html
    └── slot-chip/
        ├── slot-chip.component.ts       # Individual clickable slot
        └── slot-chip.component.html
```

---

## Implementation Steps

### Step 1: Services

**`provider.service.ts`**
```typescript
@Injectable({ providedIn: 'root' })
export class ProviderService {
  readonly #http = inject(HttpClient);

  search(params: ProviderSearchParams): Observable<Provider[]> {
    return this.#http.get<Provider[]>('/api/providers', { params: { ...params } });
  }

  getById(id: string): Observable<Provider> {
    return this.#http.get<Provider>(`/api/providers/${id}`);
  }
}
```

**`slot.service.ts`**
```typescript
@Injectable({ providedIn: 'root' })
export class SlotService {
  readonly #http = inject(HttpClient);

  getSlots(providerId: string, date: string): Observable<Slot[]> {
    return this.#http.get<Slot[]>('/api/slots', { params: { providerId, date } });
  }
}
```

### Step 2: SlotDiscoveryStore

- `searchParams = signal<ProviderSearchParams>({...})`
- `providers = signal<Provider[]>([])`
- `slots = signal<Slot[]>([])`
- `isLoading = signal(false)` / `isSlotsLoading = signal(false)`
- `filteredSlots = computed(() => groupSlotsByDate(this.slots()))`
- `loadProviders()`: sets loading, calls service, appends or replaces based on page
- `loadSlots(providerId, date)`: sets slots loading, calls service, sets slots signal
- `refreshSlots()`: re-calls `loadSlots()` with current params (used after 409)

### Step 3: ProviderSearchComponent

- Search input → `searchTerm = signal('')`
- `toObservable(searchTerm).pipe(debounceTime(400), distinctUntilChanged())` triggers `store.loadProviders()`
- Specialty dropdown → `selectedSpecialty = signal('')`
- Provider card list uses `@for (p of store.providers(); track p.id)`
- Skeleton cards: `@if (store.isLoading()) { <app-skeleton-card /> }`
- Load More button: appends next page

### Step 4: ProviderDetailComponent

- Route param `id` → `input()` via `withComponentInputBinding()`
- On init: `store.loadSlots(id, today)`
- Date picker updates `store.selectedDate()` → triggers slot reload
- Auto-refresh: `interval(30000).pipe(takeUntilDestroyed()).subscribe(() => store.refreshSlots())`
- "Refreshing..." badge: `isSlotsLoading()` computed

### Step 5: SlotCalendarComponent

- Receives `slots: InputSignal<Slot[]>` — `input.required<Slot[]>()`
- Groups slots by date using a `computed()` inside the component
- Renders date column headers + slot chips
- Emits `slotSelected = output<Slot>()` when a chip is clicked

### Step 6: SlotChipComponent

- Inputs: `slot: InputSignal<Slot>`, `disabled: InputSignal<boolean>`
- Binding: `[class.available]`, `[class.booked]`, `[disabled]`
- Click: emits slot upward if `status === 'available'`
- Tooltip on disabled: "Slot unavailable"

### Step 7: Slot Selection → Booking Handoff

In `ProviderDetailComponent`:
```typescript
onSlotSelected(slot: Slot): void {
  const provider = this.store.selectedProvider();
  this.bookingStore.initSession({
    slotId: slot.id,
    providerId: slot.providerId,
    providerName: provider!.name,
    specialty: provider!.specialty,
    date: slot.date,
    time: slot.startTime,
    durationMinutes: slot.durationMinutes,
    location: provider!.location,
  });
  this.router.navigate(['/booking/wizard']);
}
```

---

## Open Questions

1. Does `GET /api/slots` return paginated results or all slots for a day?
2. Is there a WebSocket/SSE endpoint for live slot updates, or is polling the only option?
3. Does the backend include a `Cache-Control` or `X-Cache` header to indicate Redis staleness?
