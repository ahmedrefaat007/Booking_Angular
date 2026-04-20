import { Component, OnInit, inject } from '@angular/core';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { AdminStore } from '../admin.store';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      <h1 class="text-3xl font-bold mb-2">System Dashboard</h1>
      <p class="text-gray-500 mb-8">Overview of all HealthBooking activity.</p>

      @if (store.loadingStats()) {
        <app-spinner size="lg" label="Loading statistics…" />
      } @else {
        @let stats = store.stats();
        @if (stats) {
        <!-- High-level stats -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div class="card text-center">
            <p class="text-4xl font-bold text-primary">{{ stats.totalPatients }}</p>
            <p class="text-gray-600 mt-1">Total Patients</p>
          </div>
          <div class="card text-center">
            <p class="text-4xl font-bold text-secondary">{{ stats.totalProviders }}</p>
            <p class="text-gray-600 mt-1">Total Providers</p>
          </div>
          <div class="card text-center">
            <p class="text-4xl font-bold text-success">{{ stats.totalAppointments }}</p>
            <p class="text-gray-600 mt-1">Total Appointments</p>
          </div>
          <div class="card text-center">
            <p class="text-4xl font-bold text-orange-500">
              {{ stats.appointmentsByStatus['confirmed'] || 0 }}
            </p>
            <p class="text-gray-600 mt-1">Confirmed</p>
          </div>
        </div>

        <!-- Appointments by status breakdown -->
        <div class="card mb-8">
          <h2 class="text-xl font-semibold mb-4">Appointments by Status</h2>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            @for (entry of statusEntries(stats.appointmentsByStatus); track entry.key) {
              <div class="bg-gray-50 rounded-lg p-4 text-center">
                <p class="text-2xl font-bold" [class]="statusColor(entry.key)">{{ entry.value }}</p>
                <p class="text-sm text-gray-600 capitalize mt-1">{{ entry.key }}</p>
              </div>
            }
          </div>
        </div>
        } @else {
          <div class="card text-center py-12 text-gray-500">
            <p class="text-xl">No statistics available.</p>
            <p class="text-sm mt-2">The backend may not support this endpoint yet.</p>
            <button class="btn-primary mt-4" (click)="store.loadStats()">Retry</button>
          </div>
        }
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  readonly store = inject(AdminStore);

  ngOnInit(): void {
    this.store.loadStats();
  }

  statusEntries(map: Record<string, number>): Array<{ key: string; value: number }> {
    if (!map) return [];
    return Object.entries(map).map(([key, value]) => ({ key, value }));
  }

  statusColor(status: string): string {
    const map: Record<string, string> = {
      confirmed:    'text-green-600',
      cancelled:    'text-red-600',
      draft:        'text-gray-600',
      confirming:   'text-blue-600',
      pending_saga: 'text-yellow-600',
      failed:       'text-red-700',
    };
    return map[status] ?? 'text-gray-700';
  }
}
