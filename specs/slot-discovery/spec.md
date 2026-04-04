# Slot Discovery — Specification

## Status: approved

## 1. Goal

Enable authenticated patients to search for healthcare providers by specialty / name / location and browse **real-time available appointment slots** — powered by Redis-cached backend endpoints — with sub-second reactivity via Angular Signals.

---

## 2. User Persona

**Authenticated Patient**
- Searches "cardiology near me" or "Dr. Ahmed"
- Sees provider cards with availability indicator
- Clicks a provider → sees a calendar/list view of available slots
- Selects a slot → proceeds to Booking Engine wizard

---

## 3. Screens & Routes

| Route | Component | Notes |
|---|---|---|
| `/providers` | `ProviderSearchComponent` | Search + filter + provider cards |
| `/providers/:id` | `ProviderDetailComponent` | Single provider + slot calendar |

---

## 4. Acceptance Criteria

### AC-SLOT-01: Provider Search
- Call `GET /api/providers?specialty=&name=&page=&pageSize=10`
- Results rendered as `ProviderCardComponent` list
- Debounce search input by 400ms to reduce API calls
- Show skeleton cards during loading (signal-based `isLoading`)
- Empty state: "No providers found. Try a different search."
- Pagination: load more / infinite scroll OR numbered pages

### AC-SLOT-02: Slot Calendar View
- Call `GET /api/slots?providerId=&date=&page=&pageSize=20`
- Display slots grouped by date (e.g. "Mon 7 Apr" column headers)
- Each slot shows: start time, duration, status (available / booked)
- Redis-cached endpoint → stale time 30s; show "Refreshing..." indicator on refetch
- Auto-refresh slots every 30 seconds via `interval(30000)` + signal update
- "Slot taken" (409 from booking engine) triggers immediate slot list refresh

### AC-SLOT-03: Slot Selection
- Clicking an available slot:
  1. Calls `BookingSessionStore.initSession(slotContext)` — generates idempotency key
  2. Navigates to `/booking/wizard`
- Booked/unavailable slots show as disabled with a tooltip

### AC-SLOT-04: Filter Panel
- Client-side filters: specialty (dropdown), date range, time-of-day (morning/afternoon/evening)
- Filters stored in a `FilterStore` signal (not URL params in Phase 2)
- "Clear Filters" resets all filters and re-fetches

### AC-SLOT-05: Provider Detail
- Call `GET /api/providers/:id`
- Show: name, specialty, bio, photo, location, rating
- Rating shown as star component (read-only in Phase 2)

---

## 5. Data Models

```typescript
// provider.model.ts
export interface Provider {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  photoUrl: string;
  location: string;
  rating: number;        // 0–5
  reviewCount: number;
  nextAvailable: string; // ISO date string for availability indicator
}

// slot.model.ts
export interface Slot {
  id: string;
  providerId: string;
  date: string;           // ISO 8601 date
  startTime: string;      // HH:mm
  endTime: string;        // HH:mm
  durationMinutes: number;
  status: 'available' | 'booked' | 'locked';
}

// provider-search-params.model.ts
export interface ProviderSearchParams {
  specialty?: string;
  name?: string;
  page: number;
  pageSize: number;
}
```

---

## 6. Signal State Design

```typescript
// slot-discovery.store.ts
class SlotDiscoveryStore {
  providers     = signal<Provider[]>([]);
  slots         = signal<Slot[]>([]);
  isLoading     = signal(false);
  isSlotsLoading = signal(false);
  searchParams  = signal<ProviderSearchParams>({ page: 1, pageSize: 10 });
  selectedDate  = signal<string>(todayISO());
  selectedProvider = signal<Provider | null>(null);

  filteredSlots = computed(() =>
    this.slots().filter(s => s.status === 'available')
  );
}
```

---

## 7. Out of Scope

- Map view of providers (Phase 3+)
- Rating/review submission (separate feature)
- Insurance filter
- Video consultation slots
