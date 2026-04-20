import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AdminStore } from '../admin.store';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="dashboard">
      <nav class="dashboard__sidebar">
        <div class="dashboard__brand">HealthBooking Admin</div>

        <ul class="dashboard__nav">
          <li>
            <a routerLink="/admin/dashboard" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: true }"
               class="dashboard__nav-link">
              📊 Dashboard
            </a>
          </li>
          <li>
            <a routerLink="/admin/patients" routerLinkActive="active"
               class="dashboard__nav-link">
              👥 Patients
            </a>
          </li>
          <li>
            <a routerLink="/admin/providers" routerLinkActive="active"
               class="dashboard__nav-link">
              🩺 Providers
            </a>
          </li>
          <li>
            <a routerLink="/admin/appointments" routerLinkActive="active"
               class="dashboard__nav-link">
              📅 Appointments
            </a>
          </li>
        </ul>

        <div class="dashboard__user">
          @if (auth.currentUser(); as user) {
            <span class="dashboard__user-name">{{ user.given_name }}</span>
            <span class="text-xs text-gray-400">Administrator</span>
          }
          <button class="btn btn--secondary dashboard__logout" (click)="auth.logout()">
            Sign out
          </button>
        </div>
      </nav>

      <main class="dashboard__content">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AdminShellComponent {
  readonly auth  = inject(AuthService);
  readonly store = inject(AdminStore);
}
