import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../shared/components/toast/toast.service';
import { AppointmentService } from '../booking/services/appointment.service';
import { AppointmentTab, PatientAppointment } from './models/patient-appointment.model';
import { PatientProfile, UpdateProfileRequest } from './models/patient-profile.model';
import { PatientAppointmentService } from './services/patient-appointment.service';
import { PatientService } from './services/patient.service';

export interface DashboardState {
  appointments: PatientAppointment[];
  profile: PatientProfile | null;
  activeTab: AppointmentTab;
  loadingAppointments: boolean;
  loadingProfile: boolean;
  savingProfile: boolean;
  editingProfile: boolean;
  cancellingId: string | null;
}

@Injectable({ providedIn: 'root' })
export class DashboardStore {
  readonly #apptService    = inject(PatientAppointmentService);
  readonly #patientService = inject(PatientService);
  readonly #cancelService  = inject(AppointmentService);
  readonly #toast          = inject(ToastService);

  readonly #state = signal<DashboardState>({
    appointments: [],
    profile: null,
    activeTab: 'upcoming',
    loadingAppointments: false,
    loadingProfile: false,
    savingProfile: false,
    editingProfile: false,
    cancellingId: null,
  });

  // ── Read signals ──────────────────────────────────────────────────────────
  readonly appointments      = computed(() => this.#state().appointments);
  readonly profile           = computed(() => this.#state().profile);
  readonly activeTab         = computed(() => this.#state().activeTab);
  readonly loadingAppointments = computed(() => this.#state().loadingAppointments);
  readonly loadingProfile    = computed(() => this.#state().loadingProfile);
  readonly savingProfile     = computed(() => this.#state().savingProfile);
  readonly editingProfile    = computed(() => this.#state().editingProfile);
  readonly cancellingId      = computed(() => this.#state().cancellingId);

  readonly upcomingAppointments = computed(() =>
    this.#state().appointments.filter(a =>
      a.status === 'confirmed' && new Date(a.startTimeUtc) >= new Date()
    )
  );
  readonly pastAppointments = computed(() =>
    this.#state().appointments.filter(a =>
      a.status === 'confirmed' && new Date(a.startTimeUtc) < new Date()
    )
  );
  readonly cancelledAppointments = computed(() =>
    this.#state().appointments.filter(a => a.status === 'cancelled')
  );

  // ── Actions ──────────────────────────────────────────────────────────────

  loadAppointments(): void {
    this.#patch({ loadingAppointments: true });
    this.#apptService.getAll().subscribe({
      next: (appointments) => this.#patch({ appointments, loadingAppointments: false }),
      error: () => {
        this.#patch({ loadingAppointments: false });
        this.#toast.show({ message: 'Could not load appointments.', type: 'error' });
      },
    });
  }

  loadProfile(): void {
    this.#patch({ loadingProfile: true });
    this.#patientService.getProfile().subscribe({
      next: (profile) => this.#patch({ profile, loadingProfile: false }),
      error: () => {
        this.#patch({ loadingProfile: false });
        this.#toast.show({ message: 'Could not load profile.', type: 'error' });
      },
    });
  }

  setTab(tab: AppointmentTab): void {
    this.#patch({ activeTab: tab });
  }

  startEditProfile(): void {
    this.#patch({ editingProfile: true });
  }

  cancelEditProfile(): void {
    this.#patch({ editingProfile: false });
  }

  saveProfile(request: UpdateProfileRequest): void {
    this.#patch({ savingProfile: true });
    this.#patientService.updateProfile(request).subscribe({
      next: (profile) => {
        this.#patch({ profile, savingProfile: false, editingProfile: false });
        this.#toast.show({ message: 'Profile updated.', type: 'success' });
      },
      error: () => {
        this.#patch({ savingProfile: false });
        this.#toast.show({ message: 'Could not save profile.', type: 'error' });
      },
    });
  }

  /**
   * Optimistic cancellation:
   * 1. Snapshot current appointments list
   * 2. Immediately update the appointment status in the signal (UI reflects instantly)
   * 3. Call the cancel API
   * 4. On API error → rollback to the snapshot and show an error toast
   */
  cancelAppointment(bookingId: string): void {
    const snapshot = this.#state().appointments;

    // Optimistic update
    const optimistic = snapshot.map(a =>
      a.bookingId === bookingId ? { ...a, status: 'cancelled' as const } : a
    );
    this.#patch({ appointments: optimistic, cancellingId: bookingId });

    this.#cancelService.cancel(bookingId).subscribe({
      next: () => {
        this.#patch({ cancellingId: null });
        this.#toast.show({ message: 'Appointment cancelled.', type: 'success' });
      },
      error: () => {
        // Rollback to snapshot
        this.#patch({ appointments: snapshot, cancellingId: null });
        this.#toast.show({ message: 'Cancellation failed. Please try again.', type: 'error' });
      },
    });
  }

  reset(): void {
    this.#state.set({
      appointments: [],
      profile: null,
      activeTab: 'upcoming',
      loadingAppointments: false,
      loadingProfile: false,
      savingProfile: false,
      editingProfile: false,
      cancellingId: null,
    });
  }

  #patch(partial: Partial<DashboardState>): void {
    this.#state.update(s => ({ ...s, ...partial }));
  }
}
