import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { SlotCalendarComponent } from '../components/slot-calendar/slot-calendar.component';
import { Slot } from '../models/slot.model';
import { SlotDiscoveryStore } from '../slot-discovery.store';
import { ProviderService } from '../services/provider.service';

@Component({
  selector: 'app-provider-detail',
  standalone: true,
  imports: [SpinnerComponent, SlotCalendarComponent, RouterLink],
  templateUrl: './provider-detail.component.html',
})
export class ProviderDetailComponent implements OnInit {
  readonly store           = inject(SlotDiscoveryStore);
  readonly #route          = inject(ActivatedRoute);
  readonly #router         = inject(Router);
  readonly #providerService = inject(ProviderService);

  ngOnInit(): void {
    // Restore provider from URL if page was deep-linked / refreshed
    if (!this.store.selectedProvider()) {
      const id = this.#route.snapshot.paramMap.get('id')!;
      this.#providerService.getById(id).subscribe({
        next: provider => {
          // Set provider state without triggering navigation
          this.store.selectProvider(provider);
        },
        error: () => this.#router.navigate(['/providers']),
      });
    }
  }

  onSlotSelected(slot: Slot): void {
    this.store.selectSlot(slot);
    this.#router.navigate(['/booking/new'], {
      queryParams: {
        slotId:     slot.id,
        providerId: this.store.selectedProvider()?.id,
      },
    });
  }

  onDateChanged(date: string): void {
    this.store.loadSlotsForDate(date);
  }
}
