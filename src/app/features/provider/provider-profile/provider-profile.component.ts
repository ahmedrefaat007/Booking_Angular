import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { ProviderPortalStore } from '../provider-portal.store';
import { UpdateProviderProfileRequest } from '../models/provider-portal.model';

@Component({
  selector: 'app-provider-profile',
  standalone: true,
  imports: [ReactiveFormsModule, SpinnerComponent],
  template: `
    <div class="p-8 max-w-3xl mx-auto">
      <h1 class="text-3xl font-bold mb-6">Provider Profile</h1>

      @if (store.loadingProfile()) {
        <app-spinner size="lg" label="Loading profile…" />
      } @else {
        @let profile = store.profile();
        @if (profile) {
        <!-- Read-only view -->
        @if (!store.editingProfile()) {
          <div class="card mb-6">
            <div class="flex justify-between items-start mb-4">
              <div>
                <h2 class="text-2xl font-semibold">
                  Dr. {{ profile.firstName }} {{ profile.lastName }}
                </h2>
                <p class="text-gray-600">{{ profile.specialty }}</p>
                <p class="text-gray-500 text-sm">License: {{ profile.licenseNumber }}</p>
              </div>
              <button class="btn-secondary" (click)="store.startEditProfile()">Edit Profile</button>
            </div>

            <hr class="my-4" />

            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p class="text-gray-500 font-medium">Email</p>
                <p>{{ profile.email }}</p>
              </div>
              <div>
                <p class="text-gray-500 font-medium">Clinic</p>
                <p>{{ profile.clinicName || '—' }}</p>
              </div>
              <div>
                <p class="text-gray-500 font-medium">Address</p>
                <p>{{ profile.clinicAddress || '—' }}</p>
              </div>
              <div>
                <p class="text-gray-500 font-medium">City</p>
                <p>{{ profile.city || '—' }}</p>
              </div>
              <div>
                <p class="text-gray-500 font-medium">Languages</p>
                <p>{{ profile.languages.join(', ') || '—' }}</p>
              </div>
              <div>
                <p class="text-gray-500 font-medium">Accepts New Patients</p>
                <p>{{ profile.acceptsNewPatients ? 'Yes' : 'No' }}</p>
              </div>
            </div>

            @if (profile.bio) {
              <div class="mt-4">
                <p class="text-gray-500 font-medium text-sm">Bio</p>
                <p class="text-sm mt-1">{{ profile.bio }}</p>
              </div>
            }
          </div>
        } @else {
          <!-- Edit form -->
          <div class="card">
            <h2 class="text-xl font-semibold mb-4">Edit Profile</h2>
            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium mb-1 text-gray-700">Clinic Name</label>
                  <input type="text" formControlName="clinicName" class="input-field" />
                </div>
                <div>
                  <label class="block text-sm font-medium mb-1 text-gray-700">City</label>
                  <input type="text" formControlName="city" class="input-field" />
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium mb-1 text-gray-700">Clinic Address</label>
                <input type="text" formControlName="clinicAddress" class="input-field" />
              </div>

              <div>
                <label class="block text-sm font-medium mb-1 text-gray-700">Bio</label>
                <textarea formControlName="bio" class="input-field" rows="4"
                  placeholder="Tell patients about yourself…"></textarea>
              </div>

              <div class="flex items-center gap-2">
                <input type="checkbox" id="acceptsNew" formControlName="acceptsNewPatients"
                  class="w-4 h-4" />
                <label for="acceptsNew" class="text-sm font-medium text-gray-700">
                  Accepting New Patients
                </label>
              </div>

              <div class="flex gap-3 pt-2">
                <button type="submit" class="btn-primary"
                  [disabled]="form.invalid || store.savingProfile()">
                  @if (store.savingProfile()) {
                    <app-spinner size="sm" label="Saving…" />
                  } @else {
                    Save Changes
                  }
                </button>
                <button type="button" class="btn-secondary" (click)="store.cancelEditProfile()">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        }
        }
      }
    </div>
  `,
})
export class ProviderProfileComponent implements OnInit {
  readonly store = inject(ProviderPortalStore);
  readonly #fb   = inject(FormBuilder);

  readonly form = this.#fb.group({
    clinicName:          [''],
    clinicAddress:       [''],
    city:                [''],
    bio:                 [''],
    acceptsNewPatients:  [true, Validators.required],
  });

  ngOnInit(): void {
    const profile = this.store.profile();
    if (profile) {
      this.form.patchValue({
        clinicName:         profile.clinicName ?? '',
        clinicAddress:      profile.clinicAddress ?? '',
        city:               profile.city ?? '',
        bio:                profile.bio ?? '',
        acceptsNewPatients: profile.acceptsNewPatients,
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const req: UpdateProviderProfileRequest = {
      clinicName:         this.form.value.clinicName || undefined,
      clinicAddress:      this.form.value.clinicAddress || undefined,
      city:               this.form.value.city || undefined,
      bio:                this.form.value.bio || undefined,
      acceptsNewPatients: this.form.value.acceptsNewPatients ?? true,
    };
    this.store.saveProfile(req);
  }
}
