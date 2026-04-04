import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetails } from '../../../core/models/problem-details.model';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

/** Cross-field validator: confirmPassword must match password */
const passwordMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const pw = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return pw && confirm && pw !== confirm ? { passwordMismatch: true } : null;
};

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SpinnerComponent],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  readonly #fb = inject(FormBuilder);
  readonly #auth = inject(AuthService);

  readonly loading = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.#fb.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      phoneNumber: ['', Validators.pattern(/^\+?[0-9\s\-().]{7,20}$/)],
    },
    { validators: passwordMatchValidator },
  );

  get f() { return this.form.controls; }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.serverError.set(null);
    this.form.disable();

    const { firstName, lastName, email, password, phoneNumber } = this.form.getRawValue();

    this.#auth
      .register({ firstName: firstName!, lastName: lastName!, email: email!, password: password!, phoneNumber: phoneNumber || undefined })
      .subscribe({
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.form.enable();
          const problem = err.error as ProblemDetails;
          // Map RFC 7807 field errors onto form controls
          if (problem?.errors) {
            for (const [field, messages] of Object.entries(problem.errors)) {
              const ctrl = this.form.get(field.charAt(0).toLowerCase() + field.slice(1));
              ctrl?.setErrors({ serverError: messages[0] });
            }
          } else {
            this.serverError.set(problem?.detail ?? 'Registration failed. Please try again.');
          }
        },
      });
  }
}
