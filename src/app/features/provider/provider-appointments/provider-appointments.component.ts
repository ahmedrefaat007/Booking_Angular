import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProviderPortalStore } from '../provider-portal.store';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { ProviderAppointment } from '../models/provider-portal.model';

type FilterTab = 'upcoming' | 'all';

@Component({
  selector: 'app-provider-appointments',
  standalone: true,
  imports: [DatePipe, SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      <h1 class="text-3xl font-bold mb-6">Appointments</h1>

      <!-- Tabs -->
      <div class="flex border-b mb-6">
        <button
          class="px-6 py-3 font-medium text-sm transition"
          [class.border-b-2]="activeTab() === 'upcoming'"
          [class.border-primary]="activeTab() === 'upcoming'"
          [class.text-primary]="activeTab() === 'upcoming'"
          [class.text-gray-500]="activeTab() !== 'upcoming'"
          (click)="activeTab.set('upcoming')">
          Upcoming
        </button>
        <button
          class="px-6 py-3 font-medium text-sm transition"
          [class.border-b-2]="activeTab() === 'all'"
          [class.border-primary]="activeTab() === 'all'"
          [class.text-primary]="activeTab() === 'all'"
          [class.text-gray-500]="activeTab() !== 'all'"
          (click)="activeTab.set('all')">
          All
        </button>
      </div>

      @if (store.loadingAppointments()) {
        <app-spinner size="lg" label="Loading appointments…" />
      } @else {
        @let list = activeTab() === 'upcoming' ? store.upcomingAppointments() : store.appointments();

        @if (list.length === 0) {
          <div class="text-center py-16 text-gray-500">
            <p class="text-xl">No appointments found.</p>
          </div>
        } @else {
          <div class="space-y-4">
            @for (apt of list; track apt.bookingId) {
              <div class="card flex items-start justify-between gap-4">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-1">
                    <span [class]="getStatusClass(apt.status)">{{ apt.status }}</span>
                    <span class="text-sm text-gray-500">{{ apt.locationType }}</span>
                  </div>
                  <h3 class="font-semibold text-lg">{{ apt.patientName }}</h3>
                  <p class="text-gray-600 text-sm">
                    {{ apt.startTimeUtc | date:'MMM d, yyyy' }} ·
                    {{ apt.startTimeUtc | date:'HH:mm' }} – {{ apt.endTimeUtc | date:'HH:mm' }}
                    ({{ apt.durationMinutes }} min)
                  </p>
                  @if (apt.patientNote) {
                    <p class="text-gray-500 text-sm mt-1 italic">"{{ apt.patientNote }}"</p>
                  }
                  @if (apt.teleHealthUrl && apt.locationType === 'telehealth') {
                    <a [href]="apt.teleHealthUrl" target="_blank" rel="noopener"
                       class="text-secondary text-sm mt-1 inline-block hover:underline">
                      🔗 Join Telehealth Call
                    </a>
                  }
                </div>

                <div class="flex flex-col gap-2 min-w-fit">
                  @if (apt.status === 'confirming' || apt.status === 'pending_saga') {
                    <button class="btn-primary text-sm"
                      [disabled]="store.actionId() === apt.bookingId"
                      (click)="onConfirm(apt)">
                      Confirm
                    </button>
                  }
                  @if (apt.status === 'confirmed') {
                    <button class="btn-danger text-sm"
                      [disabled]="store.actionId() === apt.bookingId"
                      (click)="onNoShow(apt)">
                      Mark No-Show
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class ProviderAppointmentsComponent implements OnInit {
  readonly store     = inject(ProviderPortalStore);
  readonly activeTab = signal<FilterTab>('upcoming');

  ngOnInit(): void {
    this.store.loadAppointments();
  }

  onConfirm(apt: ProviderAppointment): void {
    this.store.confirmAppointment(apt.bookingId);
  }

  onNoShow(apt: ProviderAppointment): void {
    this.store.markNoShow(apt.bookingId);
  }

  getStatusClass(status: string): string {
    const base = 'px-2 py-0.5 rounded-full text-xs font-semibold';
    const map: Record<string, string> = {
      confirmed:    'bg-green-100 text-green-700',
      confirming:   'bg-blue-100 text-blue-700',
      pending_saga: 'bg-yellow-100 text-yellow-700',
      cancelled:    'bg-red-100 text-red-700',
      failed:       'bg-red-100 text-red-700',
      draft:        'bg-gray-100 text-gray-600',
    };
    return `${base} ${map[status] ?? 'bg-gray-100 text-gray-600'}`;
  }
}
