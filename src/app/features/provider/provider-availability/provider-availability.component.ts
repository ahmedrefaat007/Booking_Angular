import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ProviderPortalStore } from '../provider-portal.store';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { DefineAvailabilityRequest } from '../models/provider-portal.model';

@Component({
  selector: 'app-provider-availability',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, SpinnerComponent],
  template: `
    <div class="p-8 max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-2">Manage Availability</h1>
      <p class="text-gray-500 mb-8">Define time blocks and let the system generate 30-minute slots automatically.</p>

      <!-- Define availability form -->
      <div class="card mb-8">
        <h2 class="text-xl font-semibold mb-4">Add Availability Block</h2>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium mb-1 text-gray-700">Date</label>
            <input type="date" formControlName="date" class="input-field"
              [min]="today" />
            @if (f['date'].invalid && f['date'].touched) {
              <span class="text-red-500 text-xs mt-1">Date is required.</span>
            }
          </div>

          <div>
            <label class="block text-sm font-medium mb-1 text-gray-700">Location Type</label>
            <select formControlName="locationType" class="input-field">
              <option value="in-person">In-Person</option>
              <option value="telehealth">Telehealth</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-1 text-gray-700">Start Time</label>
            <input type="time" formControlName="startTime" class="input-field" />
            @if (f['startTime'].invalid && f['startTime'].touched) {
              <span class="text-red-500 text-xs mt-1">Start time is required.</span>
            }
          </div>

          <div>
            <label class="block text-sm font-medium mb-1 text-gray-700">End Time</label>
            <input type="time" formControlName="endTime" class="input-field" />
            @if (f['endTime'].invalid && f['endTime'].touched) {
              <span class="text-red-500 text-xs mt-1">End time is required.</span>
            }
            @if (form.errors?.['timeOrder'] && f['endTime'].touched) {
              <span class="text-red-500 text-xs mt-1">End time must be after start time.</span>
            }
          </div>

          <div class="md:col-span-2">
            <button type="submit" class="btn-primary"
              [disabled]="form.invalid || store.definingAvailability()">
              @if (store.definingAvailability()) {
                <app-spinner size="sm" label="Creating slots…" />
              } @else {
                Generate 30-min Slots
              }
            </button>
          </div>
        </form>
      </div>

      <!-- Existing slots -->
      <div class="card">
        <h2 class="text-xl font-semibold mb-4">Current Slots</h2>

        @if (store.loadingSlots()) {
          <app-spinner size="md" label="Loading slots…" />
        } @else if (store.slots().length === 0) {
          <p class="text-gray-500">No slots defined yet. Use the form above to add availability.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-gray-50">
                <tr>
                  <th class="text-left px-4 py-3 font-semibold text-gray-600">Date</th>
                  <th class="text-left px-4 py-3 font-semibold text-gray-600">Time</th>
                  <th class="text-left px-4 py-3 font-semibold text-gray-600">Duration</th>
                  <th class="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
                  <th class="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (slot of store.slots(); track slot.id) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3">{{ slot.startTimeUtc | date:'MMM d, yyyy' }}</td>
                    <td class="px-4 py-3">
                      {{ slot.startTimeUtc | date:'HH:mm' }} – {{ slot.endTimeUtc | date:'HH:mm' }}
                    </td>
                    <td class="px-4 py-3">{{ slot.durationMinutes }} min</td>
                    <td class="px-4 py-3">{{ slot.locationType }}</td>
                    <td class="px-4 py-3">
                      <span [class]="getStatusClass(slot.status)">{{ slot.status }}</span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class ProviderAvailabilityComponent implements OnInit {
  readonly store = inject(ProviderPortalStore);
  readonly #fb   = inject(FormBuilder);

  readonly today = new Date().toISOString().slice(0, 10);

  readonly form = this.#fb.group(
    {
      date:         ['', Validators.required],
      startTime:    ['', Validators.required],
      endTime:      ['', Validators.required],
      locationType: ['in-person', Validators.required],
    },
    { validators: this.#timeOrderValidator.bind(this) },
  );

  get f() { return this.form.controls; }

  ngOnInit(): void {
    this.store.loadSlots();
  }

  #timeOrderValidator(group: any) {
    const start = group.get('startTime')?.value;
    const end   = group.get('endTime')?.value;
    if (start && end && start >= end) return { timeOrder: true };
    return null;
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const { date, startTime, endTime, locationType } = this.form.getRawValue();
    const req: DefineAvailabilityRequest = {
      date: date!,
      startTime: startTime!,
      endTime: endTime!,
      locationType: locationType as 'in-person' | 'telehealth',
    };
    this.store.defineAvailability(req);
    this.form.reset({ locationType: 'in-person' });
  }

  getStatusClass(status: string): string {
    const base = 'px-2 py-0.5 rounded-full text-xs font-semibold';
    const map: Record<string, string> = {
      available: 'bg-green-100 text-green-700',
      locked:    'bg-yellow-100 text-yellow-700',
      booked:    'bg-blue-100 text-blue-700',
    };
    return `${base} ${map[status] ?? 'bg-gray-100 text-gray-600'}`;
  }
}
