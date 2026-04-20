import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../shared/components/toast/toast.service';
import {
  DefineAvailabilityRequest,
  ProviderAppointment,
  ProviderProfile,
  UpdateProviderProfileRequest,
} from './models/provider-portal.model';
import { ProviderPortalService } from './services/provider-portal.service';
import { Slot } from '../slot-discovery/models/slot.model';

export interface ProviderPortalState {
  profile: ProviderProfile | null;
  appointments: ProviderAppointment[];
  slots: Slot[];
  loadingProfile: boolean;
  loadingAppointments: boolean;
  loadingSlots: boolean;
  savingProfile: boolean;
  definingAvailability: boolean;
  editingProfile: boolean;
  actionId: string | null;
}

const INITIAL: ProviderPortalState = {
  profile: null,
  appointments: [],
  slots: [],
  loadingProfile: false,
  loadingAppointments: false,
  loadingSlots: false,
  savingProfile: false,
  definingAvailability: false,
  editingProfile: false,
  actionId: null,
};

@Injectable({ providedIn: 'root' })
export class ProviderPortalStore {
  readonly #svc   = inject(ProviderPortalService);
  readonly #toast = inject(ToastService);

  readonly #state = signal<ProviderPortalState>(INITIAL);

  readonly profile              = computed(() => this.#state().profile);
  readonly appointments         = computed(() => this.#state().appointments);
  readonly slots                = computed(() => this.#state().slots);
  readonly loadingProfile       = computed(() => this.#state().loadingProfile);
  readonly loadingAppointments  = computed(() => this.#state().loadingAppointments);
  readonly loadingSlots         = computed(() => this.#state().loadingSlots);
  readonly savingProfile        = computed(() => this.#state().savingProfile);
  readonly definingAvailability = computed(() => this.#state().definingAvailability);
  readonly editingProfile       = computed(() => this.#state().editingProfile);
  readonly actionId             = computed(() => this.#state().actionId);

  readonly todayAppointments = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.#state().appointments.filter(a =>
      a.startTimeUtc.startsWith(today) && a.status === 'confirmed',
    );
  });

  readonly upcomingAppointments = computed(() => {
    const now = new Date();
    return this.#state().appointments
      .filter(a => a.status === 'confirmed' && new Date(a.startTimeUtc) >= now)
      .sort((a, b) => new Date(a.startTimeUtc).getTime() - new Date(b.startTimeUtc).getTime());
  });

  loadProfile(): void {
    this.#patch({ loadingProfile: true });
    this.#svc.getProfile().subscribe({
      next: profile => this.#patch({ profile, loadingProfile: false }),
      error: () => {
        this.#patch({ loadingProfile: false });
        this.#toast.show({ message: 'Could not load provider profile.', type: 'error' });
      },
    });
  }

  startEditProfile(): void { this.#patch({ editingProfile: true }); }
  cancelEditProfile(): void { this.#patch({ editingProfile: false }); }

  saveProfile(req: UpdateProviderProfileRequest): void {
    this.#patch({ savingProfile: true });
    this.#svc.updateProfile(req).subscribe({
      next: profile => {
        this.#patch({ profile, savingProfile: false, editingProfile: false });
        this.#toast.show({ message: 'Profile updated.', type: 'success' });
      },
      error: () => {
        this.#patch({ savingProfile: false });
        this.#toast.show({ message: 'Could not save profile.', type: 'error' });
      },
    });
  }

  loadAppointments(): void {
    const providerId = this.#state().profile?.providerId;
    if (!providerId) return;
    this.#patch({ loadingAppointments: true });
    this.#svc.getAppointments(providerId).subscribe({
      next: appointments => this.#patch({ appointments, loadingAppointments: false }),
      error: () => {
        this.#patch({ loadingAppointments: false });
        this.#toast.show({ message: 'Could not load appointments.', type: 'error' });
      },
    });
  }

  loadSlots(): void {
    const providerId = this.#state().profile?.providerId;
    if (!providerId) return;
    this.#patch({ loadingSlots: true });
    this.#svc.getSlots(providerId).subscribe({
      next: slots => this.#patch({ slots, loadingSlots: false }),
      error: () => {
        this.#patch({ loadingSlots: false });
        this.#toast.show({ message: 'Could not load slots.', type: 'error' });
      },
    });
  }

  defineAvailability(req: DefineAvailabilityRequest): void {
    const providerId = this.#state().profile?.providerId;
    if (!providerId) return;
    this.#patch({ definingAvailability: true });
    this.#svc.defineAvailability(providerId, req).subscribe({
      next: newSlots => {
        const existing = this.#state().slots;
        this.#patch({
          slots: [...existing, ...newSlots],
          definingAvailability: false,
        });
        this.#toast.show({
          message: `${newSlots.length} slot(s) created successfully.`,
          type: 'success',
        });
      },
      error: () => {
        this.#patch({ definingAvailability: false });
        this.#toast.show({ message: 'Could not define availability.', type: 'error' });
      },
    });
  }

  confirmAppointment(bookingId: string): void {
    const snapshot = this.#state().appointments;
    this.#patch({
      appointments: snapshot.map(a =>
        a.bookingId === bookingId ? { ...a, status: 'confirmed' as const } : a,
      ),
      actionId: bookingId,
    });
    this.#svc.confirmAppointment(bookingId).subscribe({
      next: () => {
        this.#patch({ actionId: null });
        this.#toast.show({ message: 'Appointment confirmed.', type: 'success' });
      },
      error: () => {
        this.#patch({ appointments: snapshot, actionId: null });
        this.#toast.show({ message: 'Could not confirm appointment.', type: 'error' });
      },
    });
  }

  markNoShow(bookingId: string): void {
    const snapshot = this.#state().appointments;
    this.#patch({
      appointments: snapshot.map(a =>
        a.bookingId === bookingId ? { ...a, status: 'cancelled' as const } : a,
      ),
      actionId: bookingId,
    });
    this.#svc.markNoShow(bookingId).subscribe({
      next: () => {
        this.#patch({ actionId: null });
        this.#toast.show({ message: 'Marked as no-show.', type: 'success' });
      },
      error: () => {
        this.#patch({ appointments: snapshot, actionId: null });
        this.#toast.show({ message: 'Could not update appointment.', type: 'error' });
      },
    });
  }

  reset(): void { this.#state.set(INITIAL); }

  #patch(partial: Partial<ProviderPortalState>): void {
    this.#state.update(s => ({ ...s, ...partial }));
  }
}
