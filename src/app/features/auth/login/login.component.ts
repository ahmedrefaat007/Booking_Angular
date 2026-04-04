import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetails } from '../../../core/models/problem-details.model';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { HttpErrorResponse } from '@angular/common/http';

/**
 * LoginComponent — authenticates the patient via ROPC (dev) or PKCE redirect (prod).
 *
 * Uses Reactive Forms for:
 * 1. Client-side validation with typed form controls
 * 2. Programmatic server-error mapping from RFC 7807 Problem Details
 * 3. Disable-on-submit pattern to prevent double submissions
 *
 * The loading signal drives the button state and spinner visibility.
 * No NgRx, no Subject — pure signal + observable pattern.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SpinnerComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  readonly #fb = inject(FormBuilder);
  readonly #auth = inject(AuthService);
  readonly #route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.#fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  get email() { return this.form.controls.email; }
  get password() { return this.form.controls.password; }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;

    const returnUrl = this.#route.snapshot.queryParams['returnUrl'] ?? '/dashboard';
    this.loading.set(true);
    this.serverError.set(null);
    this.form.disable();

    this.#auth
      .login({ username: this.email.value!, password: this.password.value! }, returnUrl)
      .subscribe({
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.form.enable();
          const problem = err.error as ProblemDetails;
          if (err.status === 400 && problem?.title?.toLowerCase().includes('invalid_grant')) {
            this.serverError.set('Invalid email or password. Please try again.');
          } else {
            this.serverError.set(problem?.detail ?? 'Login failed. Please try again.');
          }
        },
      });
  }
}
