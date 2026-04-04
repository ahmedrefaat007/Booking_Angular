import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription, interval, take } from 'rxjs';
import { ToastService } from '../../shared/components/toast/toast.service';
import { CryptionService } from '../../core/services/cryption.service';
import { SlotDiscoveryStore } from '../slot-discovery/slot-discovery.store';
import { BookingResponse, BookingSagaStatus, BookingStatus } from './models/booking.model';
import { AppointmentService } from './services/appointment.service';

export type WizardStep = 'review' | 'confirming' | 'result';

export interface BookingSessionState {
  step: WizardStep;
  slotId: string | null;
  providerId: string | null;
  patientNote: string;
  idempotencyKey: string;
  booking: BookingResponse | null;
  status: BookingStatus | null;
  errorMessage: string | null;
  pollCount: number;
}

@Injectable({ providedIn: 'root' })
export class BookingSessionStore {
  readonly #appointmentService = inject(AppointmentService);
  readonly #slotStore          = inject(SlotDiscoveryStore);
  readonly #cryption           = inject(CryptionService);
  readonly #toast              = inject(ToastService);
  readonly #router             = inject(Router);

  #pollSubscription: Subscription | null = null;

  readonly #state = signal<BookingSessionState>({
    step: 'review',
    slotId: null,
    providerId: null,
    patientNote: '',
    idempotencyKey: '',
    booking: null,
    status: null,
    errorMessage: null,
    pollCount: 0,
  });

  // ── Public read signals ──────────────────────────────────────────────────
  readonly step          = computed(() => this.#state().step);
  readonly slotId        = computed(() => this.#state().slotId);
  readonly providerId    = computed(() => this.#state().providerId);
  readonly patientNote   = computed(() => this.#state().patientNote);
  readonly booking       = computed(() => this.#state().booking);
  readonly status        = computed(() => this.#state().status);
  readonly errorMessage  = computed(() => this.#state().errorMessage);
  readonly isConfirming  = computed(() => this.#state().step === 'confirming');

  // ── Derived from SlotDiscoveryStore ──────────────────────────────────────
  readonly selectedSlot     = computed(() => this.#slotStore.selectedSlot());
  readonly selectedProvider = computed(() => this.#slotStore.selectedProvider());

  // ── Actions ──────────────────────────────────────────────────────────────

  initSession(slotId: string, providerId: string): void {
    this.#state.update(s => ({
      ...s,
      slotId,
      providerId,
      step: 'review',
      idempotencyKey: this.#cryption.generateIdempotencyKey(),
      booking: null,
      status: null,
      errorMessage: null,
      pollCount: 0,
    }));
  }

  setPatientNote(note: string): void {
    this.#state.update(s => ({ ...s, patientNote: note }));
  }

  confirmBooking(): void {
    const { slotId, providerId, patientNote, idempotencyKey } = this.#state();
    if (!slotId || !providerId) return;

    this.#state.update(s => ({ ...s, step: 'confirming', errorMessage: null }));

    this.#appointmentService.book({
      slotId,
      providerId,
      patientNote: patientNote || undefined,
      idempotencyKey,
    }).subscribe({
      next: (booking: BookingResponse) => {
        this.#state.update(s => ({ ...s, booking, status: booking.status }));
        if (booking.status === 'confirmed') {
          this.#onSuccess();
        } else {
          // Saga is running asynchronously — start polling
          this.#startPolling(booking.bookingId);
        }
      },
      error: () => {
        // 409/503 are handled globally by ErrorInterceptor
        // This handles unexpected failures
        this.#state.update(s => ({
          ...s,
          step: 'result',
          status: 'failed',
          errorMessage: 'Booking could not be completed. Please try again.',
        }));
      },
    });
  }

  cancelActiveBooking(): void {
    const booking = this.#state().booking;
    if (!booking) return;

    this.#appointmentService.cancel(booking.bookingId).subscribe({
      next: () => {
        this.#stopPolling();
        this.reset();
        this.#router.navigate(['/providers']);
      },
      error: () => {
        this.#toast.show({ message: 'Cancellation failed. Please contact support.', type: 'error' });
      },
    });
  }

  reset(): void {
    this.#stopPolling();
    this.#state.set({
      step: 'review',
      slotId: null,
      providerId: null,
      patientNote: '',
      idempotencyKey: '',
      booking: null,
      status: null,
      errorMessage: null,
      pollCount: 0,
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  #startPolling(bookingId: string): void {
    this.#stopPolling();
    // Poll every 3 seconds, max 10 attempts (30s total)
    this.#pollSubscription = interval(3000).pipe(take(10)).subscribe({
      next: (attempt: number) => {
        this.#state.update(s => ({ ...s, pollCount: attempt + 1 }));
        this.#appointmentService.pollStatus(bookingId).subscribe({
          next: (saga: BookingSagaStatus) => {
            this.#state.update(s => ({ ...s, status: saga.status }));
            if (saga.status === 'confirmed') {
              this.#stopPolling();
              this.#onSuccess();
            } else if (saga.status === 'failed') {
              this.#stopPolling();
              this.#state.update(s => ({
                ...s,
                step: 'result',
                errorMessage: saga.message ?? 'Booking failed. Please select another slot.',
              }));
            }
          },
        });
      },
      complete: () => {
        // 10 polls exhausted — treat as unknown/pending
        const current = this.#state().status;
        if (current !== 'confirmed' && current !== 'failed') {
          this.#state.update(s => ({
            ...s,
            step: 'result',
            status: 'pending_saga',
            errorMessage: 'Booking is still processing. Check your email for confirmation.',
          }));
        }
      },
    });
  }

  #stopPolling(): void {
    this.#pollSubscription?.unsubscribe();
    this.#pollSubscription = null;
  }

  #onSuccess(): void {
    this.#state.update(s => ({ ...s, step: 'result' }));
    this.#toast.show({
      message: 'Appointment confirmed!',
      type: 'success',
    });
    this.#slotStore.clearSelectedSlot();
  }
}
