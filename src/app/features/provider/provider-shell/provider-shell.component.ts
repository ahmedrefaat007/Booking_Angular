import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProviderPortalStore } from '../provider-portal.store';

@Component({
  selector: 'app-provider-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="dashboard">
      <nav class="dashboard__sidebar">
        <div class="dashboard__brand">HealthBooking</div>

        <ul class="dashboard__nav">
          <li>
            <a routerLink="/provider/dashboard" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: true }"
               class="dashboard__nav-link">
              🏠 Dashboard
            </a>
          </li>
          <li>
            <a routerLink="/provider/appointments" routerLinkActive="active"
               class="dashboard__nav-link">
              📅 Appointments
            </a>
          </li>
          <li>
            <a routerLink="/provider/availability" routerLinkActive="active"
               class="dashboard__nav-link">
              🗓️ Manage Availability
            </a>
          </li>
          <li>
            <a routerLink="/provider/profile" routerLinkActive="active"
               class="dashboard__nav-link">
              👤 My Profile
            </a>
          </li>
        </ul>

        <div class="dashboard__user">
          @if (auth.currentUser(); as user) {
            <span class="dashboard__user-name">{{ user.given_name }} {{ user.family_name }}</span>
            <span class="text-xs text-gray-400">Provider</span>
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
export class ProviderShellComponent implements OnInit {
  readonly auth  = inject(AuthService);
  readonly store = inject(ProviderPortalStore);

  ngOnInit(): void {
    this.store.loadProfile();
  }
}
