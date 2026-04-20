import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ProblemDetails } from '../../../core/models/problem-details.model';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-register-provider',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SpinnerComponent],
  templateUrl: './register-provider.component.html',
})
export class RegisterProviderComponent {
  readonly #fb     = inject(FormBuilder);
  readonly #http   = inject(HttpClient);
  readonly #router = inject(Router);

  readonly loading     = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly success     = signal(false);

  readonly form = this.#fb.group({
    firstName:     ['', [Validators.required, Validators.maxLength(100)]],
    lastName:      ['', [Validators.required, Validators.maxLength(100)]],
    email:         ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    password:      ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
    specialty:     ['', [Validators.required, Validators.maxLength(100)]],
    licenseNumber: ['', [Validators.required, Validators.maxLength(50)]],
  }, { validators: this.#passwordMatchValidator() });

  get f() { return this.form.controls; }

  #passwordMatchValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const pw      = group.get('password')?.value;
      const confirm = group.get('confirmPassword')?.value;
      return pw && confirm && pw !== confirm ? { passwordMismatch: true } : null;
    };
  }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.serverError.set(null);
    this.form.disable();

    const { firstName, lastName, email, password, specialty, licenseNumber } =
      this.form.getRawValue();

    const payload = { firstName, lastName, email, password, specialty, licenseNumber };

    this.#http
      .post<{ providerId: string }>(
        `${environment.apiBaseUrl}/api/providers/register`,
        payload,
      )
      .subscribe({
        next: () => {
          this.success.set(true);
          this.loading.set(false);
          setTimeout(() => this.#router.navigate(['/auth/login']), 2000);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.form.enable();
          const problem = err.error as ProblemDetails;
          if (problem?.errors) {
            for (const [field, messages] of Object.entries(problem.errors)) {
              const ctrl = this.form.get(field.charAt(0).toLowerCase() + field.slice(1));
              ctrl?.setErrors({ serverError: (messages as string[])[0] });
            }
          } else {
            this.serverError.set(
              problem?.detail ?? err.error?.message ?? 'Registration failed. Please try again.',
            );
          }
        },
      });
  }
}
