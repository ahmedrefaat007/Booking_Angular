import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { AdminStore } from '../admin.store';

@Component({
  selector: 'app-admin-appointments',
  standalone: true,
  imports: [DatePipe, SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      <div class="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 class="text-3xl font-bold">Appointments</h1>
        <div class="flex gap-2">
          <select class="input-field w-auto" (change)="onStatusFilter($event)">
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="draft">Draft</option>
            <option value="pending_saga">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <button class="btn-secondary" (click)="store.loadAppointments()">Refresh</button>
        </div>
      </div>

      @if (store.loadingAppointments()) {
        <app-spinner size="lg" label="Loading appointments…" />
      } @else if (store.appointments().length === 0) {
        <div class="card text-center py-12 text-gray-500">
          <p class="text-xl">No appointments found.</p>
          <button class="btn-primary mt-4" (click)="store.loadAppointments()">Load Appointments</button>
        </div>
      } @else {
        <div class="card overflow-hidden p-0">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-gray-50 border-b">
                <tr>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Patient</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Provider</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Specialty</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Date & Time</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Type</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (apt of store.appointments(); track apt.bookingId) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 font-medium">{{ apt.patientName }}</td>
                    <td class="px-6 py-4 text-gray-600">{{ apt.providerName }}</td>
                    <td class="px-6 py-4 text-gray-500">{{ apt.specialty }}</td>
                    <td class="px-6 py-4 text-gray-600">
                      {{ apt.startTimeUtc | date:'MMM d, yyyy HH:mm' }}
                    </td>
                    <td class="px-6 py-4 text-gray-500 capitalize">{{ apt.locationType }}</td>
                    <td class="px-6 py-4">
                      <span [class]="getStatusClass(apt.status)">{{ apt.status }}</span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminAppointmentsComponent implements OnInit {
  readonly store = inject(AdminStore);

  ngOnInit(): void {
    this.store.loadAppointments();
  }

  onStatusFilter(event: Event): void {
    const status = (event.target as HTMLSelectElement).value || undefined;
    this.store.loadAppointments(status);
  }

  getStatusClass(status: string): string {
    const base = 'px-2 py-0.5 rounded-full text-xs font-semibold';
    const map: Record<string, string> = {
      confirmed:    'bg-green-100 text-green-700',
      cancelled:    'bg-red-100 text-red-700',
      draft:        'bg-gray-100 text-gray-600',
      confirming:   'bg-blue-100 text-blue-700',
      pending_saga: 'bg-yellow-100 text-yellow-700',
      failed:       'bg-red-100 text-red-700',
    };
    return `${base} ${map[status] ?? 'bg-gray-100 text-gray-600'}`;
  }
}
