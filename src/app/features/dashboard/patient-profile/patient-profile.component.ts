import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { DashboardStore } from '../dashboard.store';

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [ReactiveFormsModule, SpinnerComponent],
  templateUrl: './patient-profile.component.html',
})
export class PatientProfileComponent implements OnInit {
  readonly store = inject(DashboardStore);
  readonly #fb   = inject(FormBuilder);

  readonly form = this.#fb.group({
    firstName:         ['', Validators.required],
    lastName:          ['', Validators.required],
    phoneNumber:       [''],
    insuranceProvider: [''],
    insuranceMemberId: [''],
    preferredLanguage: [''],
  });

  ngOnInit(): void {
    // Populate form when profile signal updates
    const profile = this.store.profile();
    if (profile) {
      this.form.patchValue({
        firstName:         profile.firstName,
        lastName:          profile.lastName,
        phoneNumber:       profile.phoneNumber ?? '',
        insuranceProvider: profile.insuranceProvider ?? '',
        insuranceMemberId: profile.insuranceMemberId ?? '',
        preferredLanguage: profile.preferredLanguage ?? '',
      });
    }
  }

  onEdit(): void {
    this.store.startEditProfile();
  }

  onCancel(): void {
    this.store.cancelEditProfile();
    // Reset form to current profile values
    const profile = this.store.profile();
    if (profile) {
      this.form.patchValue({
        firstName: profile.firstName,
        lastName:  profile.lastName,
        phoneNumber: profile.phoneNumber ?? '',
      });
    }
  }

  onSave(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    this.store.saveProfile({
      firstName:         v.firstName!,
      lastName:          v.lastName!,
      phoneNumber:       v.phoneNumber || undefined,
      insuranceProvider: v.insuranceProvider || undefined,
      insuranceMemberId: v.insuranceMemberId || undefined,
      preferredLanguage: v.preferredLanguage || undefined,
    });
  }
}
