import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ToastService } from '../../shared/components/toast/toast.service';
import { Provider } from './models/provider.model';
import { PagedResult, ProviderSearchParams } from './models/provider-search-params.model';
import { Slot, SlotDay } from './models/slot.model';
import { ProviderService } from './services/provider.service';
import { SlotService } from './services/slot.service';

export interface SlotDiscoveryState {
  providers: Provider[];
  totalCount: number;
  selectedProvider: Provider | null;
  slotDays: SlotDay[];
  selectedSlot: Slot | null;
  searchParams: ProviderSearchParams;
  loadingProviders: boolean;
  loadingSlots: boolean;
}

const DEFAULT_PARAMS: ProviderSearchParams = {
  page: 1,
  pageSize: 12,
  locationType: 'any',
};

@Injectable({ providedIn: 'root' })
export class SlotDiscoveryStore {
  readonly #providerService = inject(ProviderService);
  readonly #slotService = inject(SlotService);
  readonly #toast = inject(ToastService);
  readonly #router = inject(Router);

  // ── State ────────────────────────────────────────────────────────────────
  readonly #state = signal<SlotDiscoveryState>({
    providers: [],
    totalCount: 0,
    selectedProvider: null,
    slotDays: [],
    selectedSlot: null,
    searchParams: { ...DEFAULT_PARAMS },
    loadingProviders: false,
    loadingSlots: false,
  });

  // ── Public read signals ──────────────────────────────────────────────────
  readonly providers      = computed(() => this.#state().providers);
  readonly totalCount     = computed(() => this.#state().totalCount);
  readonly selectedProvider = computed(() => this.#state().selectedProvider);
  readonly slotDays       = computed(() => this.#state().slotDays);
  readonly selectedSlot   = computed(() => this.#state().selectedSlot);
  readonly searchParams   = computed(() => this.#state().searchParams);
  readonly loadingProviders = computed(() => this.#state().loadingProviders);
  readonly loadingSlots   = computed(() => this.#state().loadingSlots);
  readonly hasMore        = computed(() => {
    const s = this.#state();
    return s.providers.length < s.totalCount;
  });

  // ── Actions ──────────────────────────────────────────────────────────────

  search(params: Partial<ProviderSearchParams>): void {
    const merged: ProviderSearchParams = { ...DEFAULT_PARAMS, ...params, page: 1 };
    this.#patchState({ searchParams: merged, providers: [], totalCount: 0 });
    this.#fetchProviders(merged);
  }

  loadNextPage(): void {
    const current = this.#state().searchParams;
    const next: ProviderSearchParams = { ...current, page: current.page + 1 };
    this.#patchState({ searchParams: next });
    this.#fetchProviders(next, true);
  }

  selectProvider(provider: Provider): void {
    this.#patchState({ selectedProvider: provider, slotDays: [], selectedSlot: null });
    const today = new Date().toISOString().slice(0, 10);
    this.#fetchSlots(provider.id, today);
    this.#router.navigate(['/providers', provider.id]);
  }

  loadSlotsForDate(fromDate: string): void {
    const provider = this.#state().selectedProvider;
    if (!provider) return;
    this.#fetchSlots(provider.id, fromDate);
  }

  selectSlot(slot: Slot): void {
    this.#patchState({ selectedSlot: slot });
  }

  clearSelectedSlot(): void {
    this.#patchState({ selectedSlot: null });
  }

  reset(): void {
    this.#state.set({
      providers: [],
      totalCount: 0,
      selectedProvider: null,
      slotDays: [],
      selectedSlot: null,
      searchParams: { ...DEFAULT_PARAMS },
      loadingProviders: false,
      loadingSlots: false,
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  #patchState(partial: Partial<SlotDiscoveryState>): void {
    this.#state.update(s => ({ ...s, ...partial }));
  }

  #fetchProviders(params: ProviderSearchParams, append = false): void {
    this.#patchState({ loadingProviders: true });
    this.#providerService.search(params)
      .pipe(finalize(() => this.#patchState({ loadingProviders: false })))
      .subscribe({
        next: (result: PagedResult<Provider>) => {
          this.#patchState({
            providers: append
              ? [...this.#state().providers, ...result.items]
              : result.items,
            totalCount: result.totalCount,
          });
        },
        error: () => {
          this.#toast.show({ message: 'Could not load providers. Please try again.', type: 'error' });
        },
      });
  }

  #fetchSlots(providerId: string, fromDate: string): void {
    this.#patchState({ loadingSlots: true });
    this.#slotService.getSlots(providerId, fromDate, 7)
      .pipe(finalize(() => this.#patchState({ loadingSlots: false })))
      .subscribe({
        next: (days: SlotDay[]) => this.#patchState({ slotDays: days }),
        error: () => {
          this.#toast.show({ message: 'Could not load availability. Please try again.', type: 'error' });
        },
      });
  }
}
