import { Component, OnInit, inject } from '@angular/core';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { AdminStore } from '../admin.store';

@Component({
  selector: 'app-admin-providers',
  standalone: true,
  imports: [SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-3xl font-bold">Providers</h1>
        <button class="btn-secondary" (click)="store.loadProviders()">Refresh</button>
      </div>

      @if (store.loadingProviders()) {
        <app-spinner size="lg" label="Loading providers…" />
      } @else if (store.providers().length === 0) {
        <div class="card text-center py-12 text-gray-500">
          <p class="text-xl">No providers found.</p>
          <button class="btn-primary mt-4" (click)="store.loadProviders()">Load Providers</button>
        </div>
      } @else {
        <div class="card overflow-hidden p-0">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-gray-50 border-b">
                <tr>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Name</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Specialty</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Email</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">License</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">New Patients</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (provider of store.providers(); track provider.providerId) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 font-medium">
                      Dr. {{ provider.firstName }} {{ provider.lastName }}
                    </td>
                    <td class="px-6 py-4 text-gray-600">{{ provider.specialty }}</td>
                    <td class="px-6 py-4 text-gray-600">{{ provider.email }}</td>
                    <td class="px-6 py-4 text-gray-500 text-xs">{{ provider.licenseNumber }}</td>
                    <td class="px-6 py-4">
                      @if (provider.acceptsNewPatients) {
                        <span class="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium">Yes</span>
                      } @else {
                        <span class="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">No</span>
                      }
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
export class AdminProvidersComponent implements OnInit {
  readonly store = inject(AdminStore);

  ngOnInit(): void {
    this.store.loadProviders();
  }
}
