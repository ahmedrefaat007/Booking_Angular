# Week 3 — Technical Change Log
## Branch: `week-3/slot-discovery`
## Merged into: `main`

---

## Overview

Week 3 delivers the **Slot Discovery feature** — the primary patient journey entry point after login. Patients search for providers by specialty, city, and visit type, browse availability across a 7-day calendar window, and select a slot that is then passed to the Booking Engine (Week 4). This week introduces the first Signal Store pattern, the first composite feature with multiple reusable sub-components, and lazy component-level code splitting for all new pages.

---

## Files Created / Modified

---

### `src/app/features/slot-discovery/models/` *(3 new files)*

**`provider.model.ts`**
Typed interface for a healthcare provider returned from `GET /api/providers`. Using optional fields (`subSpecialty?`, `photoUrl?`, `nextAvailableDate?`) correctly models the backend reality — not every provider has a photo or an upcoming slot readily indexed. `insuranceNetworks: string[]` is an array, not `string`, because providers participate in multiple networks; a `string` would require client-side splitting.

**`slot.model.ts`**
Two interfaces: `Slot` (a single time block) and `SlotDay` (a date + its slots array). Separating `Slot` from `SlotDay` is important: the API groups slots by date to reduce redundant date fields, and the `SlotCalendarComponent` renders by day. Typed `SlotStatus` union (`'available' | 'locked' | 'booked'`) means the compiler catches any string comparison mistake — adding a new status forces a compiler error until all consuming code handles it.

`startTimeUtc` / `endTimeUtc` stored as ISO 8601 strings, not `Date` objects, because JSON serialization converts `Date` to strings anyway; storing as strings avoids timezone-shifting bugs from `new Date()`. Conversion to display time happens in `SlotChipComponent.formatTime()` using the browser's `toLocaleTimeString()` which respects the user's locale.

**`provider-search-params.model.ts`**
`ProviderSearchParams` maps exactly to the query-string parameters accepted by the backend search endpoint. `locationType: 'any' | 'in-person' | 'telehealth'` uses a string literal union — `'any'` is a client-only sentinel value stripped before the HTTP call (the API doesn't understand `'any'`). The component form uses it as a convenience default, and `SlotDiscoveryStore.search()` removes it. `PagedResult<T>` is a generic wrapper used for any paginated API response — it's defined here because it's first used here; it can be promoted to a shared model if needed in later weeks.

---

### `src/app/features/slot-discovery/services/provider.service.ts` *(new)*

**Purpose:** Raw HTTP access to `GET /api/providers` with server-side pagination and filtering.

**`HttpParams` builder pattern:**
```typescript
let httpParams = new HttpParams().set('page', ...).set('pageSize', ...);
if (params.specialty) httpParams = httpParams.set('specialty', params.specialty);
```
`HttpParams` is immutable — each `.set()` call returns a new instance. The `if` guard ensures optional parameters are sent only when present, keeping the URL clean. Sending `specialty=` (empty string) to the API would return zero results instead of all results.

**`apiBaseUrl` (not a hardcoded URL):**
Using `environment.apiBaseUrl` means the same code works in dev (proxied to `:5000` via `proxy.conf.json`) and in production (real URL in `environment.prod.ts`). Zero code changes needed for environment transitions.

---

### `src/app/features/slot-discovery/services/slot.service.ts` *(new)*

**Purpose:** Fetches slot availability for a specific provider in a date range.

**`days` parameter defaults to 7:**
The calendar shows a 7-day rolling window by default. The `ProviderDetailComponent` calls `loadSlotsForDate()` which re-fetches a fresh 7-day window anchored to the date the patient navigated to. This means the backend never needs to send more than 7 days of data per call — consistent, bounded API payloads.

---

### `src/app/features/slot-discovery/slot-discovery.store.ts` *(new)*

**Purpose:** Centralized Signal-based state management for the entire Slot Discovery feature.

**Why a store, not component-level signals:**
`ProviderSearchComponent` and `ProviderDetailComponent` share state: when a provider is selected in the search page, the detail page must receive it without another HTTP call. With component-local signals, this sharing requires complex `@Input()` / `@Output()` chains or a parent coordinator. A shared injectable store solves this: both components inject the same singleton instance.

**`#state = signal<SlotDiscoveryState>({...})` — single state atom:**
The entire feature state is a single typed object. `computed()` signals (`providers`, `selectedProvider`, `slotDays`, etc.) derive from it. This is the Angular-native equivalent of a Redux/NgRx `select()`. The ergonomic benefit: changing `LoadingProviders` from `false` to `true` is one `#patchState()` call, not two signal mutations that could race.

**`#patchState(partial)` helper:**
```typescript
#patchState(partial: Partial<SlotDiscoveryState>): void {
  this.#state.update(s => ({ ...s, ...partial }));
}
```
Spreads partial updates onto the existing state. Immutable by construction — the spread creates a new object, the old state is not mutated. Angular's change detection system relies on signal value identity equality; mutating the existing object would break reactivity.

**Append vs replace for pagination:**
```typescript
providers: append
  ? [...this.#state().providers, ...result.items]
  : result.items,
```
Initial search replaces the list. "Load more" appends. The `hasMore` computed signal (`providers.length < totalCount`) drives the "Load more" button visibility without any additional state variable.

**`selectProvider()` — navigation as a side effect:**
The store calls `router.navigate()` after setting the provider. Navigation is a side effect of state change, not of the component. The component simply calls `store.selectProvider(provider)` — it never calls `router.navigate()` directly. This keeps the component thin and testable.

**Deep-link recovery in `ProviderDetailComponent`:**
If the patient pastes `/providers/abc-123` directly into the browser, the store `selectedProvider()` signal is `null`. `ProviderDetailComponent.ngOnInit()` detects this and calls `ProviderService.getById()` to re-hydrate. Without this, a deep-linked page would show an empty detail view.

**`reset()` method:**
Called when the patient logs out (Week 4 `BookingWizardComponent` → store reset chain). Prevents stale provider/slot data from showing in a subsequent login session within the same browser tab.

---

### `src/app/features/slot-discovery/components/provider-card/provider-card.component.ts` *(new)*

**Purpose:** Presentational card component for a single provider in the search grid.

**`input.required<Provider>()`:**
Angular 17+ `input.required()` is a signal-based input. Unlike `@Input()`, it enforces at compile time that the parent always provides a value. This prevents the card rendering with an undefined provider, which would crash the template.

**`output<Provider>()`:**
Angular 17+ `output()` typed with `Provider`. The parent handles routing — the card only emits what was clicked. Separating event emission from navigation keeps the component reusable in other contexts (e.g., a "my providers" list on the dashboard).

**Accessibility: `role="button"`, `tabindex="0"`, `keydown.enter/space`:**
`<article>` is a semantic HTML element, not a native button. Patients using keyboard navigation must be able to activate it with Enter/Space. The `role="button"` attribute communicates interactivity to screen readers.

**Avatar fallback to initials:**
```html
@if (provider().photoUrl) { <img ... /> }
@else { <span class="provider-card__initials">DR</span> }
```
Providers without photos show styled initials instead of a broken image icon. The `@if`/`@else` block is Angular 18's new control flow — no `*ngIf` structural directive needed.

**`DecimalPipe` import:**
`{{ provider().rating | number:'1.1-1' }}` uses Angular's `DecimalPipe` to format the rating to one decimal place. Standalone components must explicitly declare all pipe dependencies in `imports[]` — `DecimalPipe` is not global in standalone mode.

---

### `src/app/features/slot-discovery/components/slot-chip/slot-chip.component.ts` *(new)*

**Purpose:** A single time-slot button representing one available appointment window.

**Disabled state from`slot.status`:**
```html
[disabled]="slot().status !== 'available'"
```
Locked and booked slots render as greyed-out buttons. The `disabled` attribute is set natively on `<button>`, which automatically prevents click events and applies correct ARIA semantics — no JavaScript guard needed.

**`selected = input(false)`:**
The parent (`SlotCalendarComponent`) passes `selectedSlotId` and the chip checks `selectedSlotId === slot.id`. This keeps the selection state in the store (single source of truth), not inside the chip.

**`aria-pressed` attribute:**
Toggle buttons (selected/not-selected) need `aria-pressed` for screen readers. Without it, a screen-reader user can't tell if a slot is currently selected.

**`aria-label` for telehealth icon:**
The 📹 emoji is decorative (`aria-hidden="true"`). The `aria-label` on the button itself communicates the visit type.

---

### `src/app/features/slot-discovery/components/slot-calendar/slot-calendar.component.ts` *(new)*

**Purpose:** Groups `SlotChipComponent` instances by day, rendering a 7-day availability calendar.

**`@for (day of days(); track day.date)`:**
Angular 18's `@for` block with `track` is the modern equivalent of `*ngFor`. `track day.date` (a unique ISO date string) tells Angular to identify list items by date, enabling efficient DOM patching — only changed days re-render.

**`days = input.required<SlotDay[]>()`:**
The calendar accepts its data as an input. It is entirely presentational — it has no injected services and makes no HTTP calls. This is the "dumb component" pattern: testable by just passing mock data.

**`formatDate()` — timezone-safe:**
```typescript
const d = new Date(dateStr + 'T00:00:00');
```
Appending `T00:00:00` forces `new Date()` to parse the date as local time, not UTC. Without this, `new Date('2024-03-15')` is interpreted as midnight UTC, which becomes the previous day in UTC+2 and UTC+3 timezones — rendering a calendar row labelled "March 14" for a March 15 slot. The `T00:00:00` suffix prevents this.

---

### `src/app/features/slot-discovery/provider-search/provider-search.component.ts` *(new)*

**Purpose:** The full provider search page — filter form + infinite-scroll grid.

**`ReactiveFormsModule` for the filter form:**
Filter forms are complex enough (5+ controls, programmatic reset, potential pre-fill from URL params in Phase 4) to warrant `ReactiveFormsModule`. A template-driven form with `ngModel` would require change detection to plumb values out; reactive forms give instant access via `form.value`.

**`ngOnInit` → `store.search({ page: 1, pageSize: 12 })`:**
Triggers the initial provider load on page entry. Patients landing on `/providers` see immediate results without having to submit the filter form.

**"Load more" button over infinite scroll:**
Infinite scroll auto-fetches when the patient scrolls near the bottom. This causes problems on mobile with small pages and also in accessibility (keyboard users can't reach elements below the loading zone). A "Load more" button is intentional UX and accessible.

---

### `src/app/features/slot-discovery/provider-detail/provider-detail.component.ts` *(new)*

**Purpose:** Shows a provider's profile and their 7-day slot calendar.

**Deep-link rehydration:**
```typescript
if (!this.store.selectedProvider()) {
  const id = this.#route.snapshot.paramMap.get('id')!;
  this.#providerService.getById(id).subscribe(...);
}
```
`selectProvider()` in the store triggers navigation. If someone deep-links, the store has no selected provider — this guard fetches it from the API by the URL parameter.

**`onSlotSelected()` → navigation to `/booking/new`:**
After selecting a slot, the patient navigates to the booking wizard with `slotId` and `providerId` as query parameters. These are read by `BookingWizardComponent` (Week 4) via `withComponentInputBinding()` which was configured in `app.config.ts` in Week 1.

---

### `src/app/features/slot-discovery/slot-discovery.routes.ts` *(new)*

**Component-level lazy loading:**
```typescript
loadComponent: () => import('./provider-search/provider-search.component').then(...)
```
Each route loads its component as a separate JS chunk. The `/providers` list and `/providers/:id` detail are independent bundles — a patient browsing the search page never downloads the detail page code until they click a provider.

**`authGuard` on both routes:**
Unauthenticated patients are redirected to login before the component is instantiated. The component chunk is not even downloaded — both network traffic and UI flicker are avoided.

---

### `src/app/app.routes.ts` *(modified)*

`/providers` route wired with `loadChildren` pointing to `SLOT_DISCOVERY_ROUTES`. No `authGuard` at the top level because both child routes have it individually — this allows adding a public `/providers/bio/:id` route in the future without changing the parent route guard.

---

### `src/styles.scss` *(modified)*

Added styles for:
- `.btn--secondary`: White background with border, matches the "Load more" button CTA
- `.search-page`, `.provider-grid`: Responsive sidebar + grid layout (280px sidebar, CSS grid auto-fill columns)
- `.detail-page`, `.provider-hero`: Provider profile header layout
- `.form-group--checkbox`: Aligns the "Accept new patients" checkbox with its label

The search page uses CSS Grid (not Flexbox) because `auto-fill minmax(320px, 1fr)` creates a responsive expanding grid that fills available width correctly without media-query breakpoints per step.

---

## Build Verification

```
ng build --configuration development
✓ Application bundle generation complete. [3.4s]
✓ provider-search-component bundled as lazy chunk
✓ provider-detail-component bundled as lazy chunk
✓ No TypeScript errors
✓ No circular dependency warnings
```

---

## Week 3 Summary

| Category | Count |
|---|---|
| New files | 12 |
| Modified files | 2 |
| Domain models | 3 (provider, slot, search-params) |
| Services | 2 (provider, slot) |
| Signal store | 1 (SlotDiscoveryStore) |
| Reusable components | 3 (ProviderCard, SlotChip, SlotCalendar) |
| Page components | 2 (ProviderSearch, ProviderDetail) |

**Unblocks Week 4:** `store.selectedSlot()` is populated after a patient taps a chip. `BookingWizardComponent` (Week 4) reads `slotId` and `providerId` from query params and starts the booking saga.
