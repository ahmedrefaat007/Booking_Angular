import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../shared/components/toast/toast.service';
import { AdminAppointment, AdminPatient, AdminProvider, AdminStats } from './models/admin.model';
import { AdminService } from './services/admin.service';

export interface AdminState {
  stats: AdminStats | null;
  patients: AdminPatient[];
  providers: AdminProvider[];
  appointments: AdminAppointment[];
  loadingStats: boolean;
  loadingPatients: boolean;
  loadingProviders: boolean;
  loadingAppointments: boolean;
}

const INITIAL: AdminState = {
  stats: null,
  patients: [],
  providers: [],
  appointments: [],
  loadingStats: false,
  loadingPatients: false,
  loadingProviders: false,
  loadingAppointments: false,
};

@Injectable({ providedIn: 'root' })
export class AdminStore {
  readonly #svc   = inject(AdminService);
  readonly #toast = inject(ToastService);
  readonly #state = signal<AdminState>(INITIAL);

  readonly stats               = computed(() => this.#state().stats);
  readonly patients            = computed(() => this.#state().patients);
  readonly providers           = computed(() => this.#state().providers);
  readonly appointments        = computed(() => this.#state().appointments);
  readonly loadingStats        = computed(() => this.#state().loadingStats);
  readonly loadingPatients     = computed(() => this.#state().loadingPatients);
  readonly loadingProviders    = computed(() => this.#state().loadingProviders);
  readonly loadingAppointments = computed(() => this.#state().loadingAppointments);

  loadStats(): void {
    this.#patch({ loadingStats: true });
    this.#svc.getStats().subscribe({
      next: stats => this.#patch({ stats, loadingStats: false }),
      error: () => {
        this.#patch({ loadingStats: false });
        this.#toast.show({ message: 'Could not load system statistics.', type: 'error' });
      },
    });
  }

  loadPatients(): void {
    this.#patch({ loadingPatients: true });
    this.#svc.listPatients().subscribe({
      next: res => this.#patch({ patients: res.items, loadingPatients: false }),
      error: () => {
        this.#patch({ loadingPatients: false });
        this.#toast.show({ message: 'Could not load patients.', type: 'error' });
      },
    });
  }

  loadProviders(): void {
    this.#patch({ loadingProviders: true });
    this.#svc.listProviders().subscribe({
      next: res => this.#patch({ providers: res.items, loadingProviders: false }),
      error: () => {
        this.#patch({ loadingProviders: false });
        this.#toast.show({ message: 'Could not load providers.', type: 'error' });
      },
    });
  }

  loadAppointments(status?: string): void {
    this.#patch({ loadingAppointments: true });
    this.#svc.listAppointments(1, 50, status).subscribe({
      next: res => this.#patch({ appointments: res.items, loadingAppointments: false }),
      error: () => {
        this.#patch({ loadingAppointments: false });
        this.#toast.show({ message: 'Could not load appointments.', type: 'error' });
      },
    });
  }

  reset(): void { this.#state.set(INITIAL); }

  #patch(partial: Partial<AdminState>): void {
    this.#state.update(s => ({ ...s, ...partial }));
  }
}
