import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { AdminStore } from '../admin.store';

@Component({
  selector: 'app-admin-patients',
  standalone: true,
  imports: [DatePipe, SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-3xl font-bold">Patients</h1>
        <button class="btn-secondary" (click)="store.loadPatients()">Refresh</button>
      </div>

      @if (store.loadingPatients()) {
        <app-spinner size="lg" label="Loading patients…" />
      } @else if (store.patients().length === 0) {
        <div class="card text-center py-12 text-gray-500">
          <p class="text-xl">No patients found.</p>
          <button class="btn-primary mt-4" (click)="store.loadPatients()">Load Patients</button>
        </div>
      } @else {
        <div class="card overflow-hidden p-0">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-gray-50 border-b">
                <tr>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Name</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Email</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Phone</th>
                  <th class="text-left px-6 py-4 font-semibold text-gray-600">Registered</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (patient of store.patients(); track patient.patientId) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 font-medium">
                      {{ patient.firstName }} {{ patient.lastName }}
                    </td>
                    <td class="px-6 py-4 text-gray-600">{{ patient.email }}</td>
                    <td class="px-6 py-4 text-gray-600">{{ patient.phoneNumber || '—' }}</td>
                    <td class="px-6 py-4 text-gray-500 text-xs">{{ patient.registrationDate | date: 'mediumDate' }}</td>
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
export class AdminPatientsComponent implements OnInit {
  readonly store = inject(AdminStore);

  ngOnInit(): void {
    this.store.loadPatients();
  }
}
