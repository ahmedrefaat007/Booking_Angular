# Slot Discovery — Tasks

## Status: approved

## Progress: 0/18 tasks

---

### Phase 2.1 — Models & Services

- [ ] Create `Provider`, `Slot`, `ProviderSearchParams` interfaces under `slot-discovery/models/`
- [ ] Implement `ProviderService` with `search(params): Observable<Provider[]>` and `getById(id): Observable<Provider>`
- [ ] Implement `SlotService` with `getSlots(providerId, date): Observable<Slot[]>`

### Phase 2.2 — SlotDiscoveryStore

- [ ] Scaffold `SlotDiscoveryStore` with all signals: `providers`, `slots`, `isLoading`, `isSlotsLoading`, `searchParams`, `selectedDate`, `selectedProvider`
- [ ] Implement `filteredSlots = computed()` — filter `'available'` slots only
- [ ] Implement `groupedSlots = computed()` — group slots by date for calendar display
- [ ] Implement `loadProviders()` — sets loading, calls `ProviderService.search()`, updates signal
- [ ] Implement `appendProviders()` — for load-more pagination (appends to existing list)
- [ ] Implement `loadSlots(providerId, date)` — calls `SlotService.getSlots()`, updates slots signal
- [ ] Implement `refreshSlots()` — re-fetches with current params (triggered on 409 from booking engine)

### Phase 2.3 — Provider Search Screen

- [ ] Create `ProviderSearchComponent` (standalone) with search text input and specialty dropdown
- [ ] Wire `searchTerm = signal('')` with `toObservable().pipe(debounceTime(400), distinctUntilChanged())` → triggers `store.loadProviders()`
- [ ] Render provider cards using `@for (p of store.providers(); track p.id)` + skeleton loading state
- [ ] Implement "Load More" button that calls `store.appendProviders()` with incremented page

### Phase 2.4 — Provider Detail Screen

- [ ] Create `ProviderDetailComponent` (standalone) taking `id` as required `input()` (via `withComponentInputBinding()`)
- [ ] On init: `store.loadSlots(id, todayISO())` and `store.setSelectedProvider()`
- [ ] Add date picker that updates `store.selectedDate()` and triggers slot reload
- [ ] Set up `interval(30000).pipe(takeUntilDestroyed())` auto-refresh calling `store.refreshSlots()`
- [ ] Wire `onSlotSelected(slot)` handler that calls `bookingStore.initSession()` and navigates to `/booking/wizard`

### Phase 2.5 — Slot Components

- [ ] Create `SlotCalendarComponent` — receives `input.required<Slot[]>()`, renders date-grouped grid, emits `output<Slot>()` on selection
- [ ] Create `SlotChipComponent` — `input.required<Slot>()`, binds available/booked CSS classes, disabled state with tooltip
- [ ] Create `ProviderCardComponent` — `input.required<Provider>()`, links to `/providers/:id`

### Phase 2.6 — Routing

- [ ] Create `slot-discovery.routes.ts` with lazy routes: `/providers` and `/providers/:id`
- [ ] Register routes in `app.routes.ts` with `authGuard`
