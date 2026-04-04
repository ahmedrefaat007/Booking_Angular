import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { DashboardStore } from '../dashboard.store';
import { NotificationStore } from '../../notifications/notification.store';

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="dashboard">
      <nav class="dashboard__sidebar">
        <div class="dashboard__brand">HealthBooking</div>

        <ul class="dashboard__nav">
          <li>
            <a routerLink="/dashboard/appointments" routerLinkActive="active" class="dashboard__nav-link">
              📅 My Appointments
            </a>
          </li>
          <li>
            <a routerLink="/dashboard/profile" routerLinkActive="active" class="dashboard__nav-link">
              👤 My Profile
            </a>
          </li>
          <li>
            <a routerLink="/notifications/history" routerLinkActive="active" class="dashboard__nav-link dashboard__nav-link--notif">
              🔔 Notifications
              @if (notifStore.unreadCount() > 0) {
                <span class="badge badge--danger">{{ notifStore.unreadCount() }}</span>
              }
            </a>
          </li>
          <li>
            <a routerLink="/notifications/preferences" routerLinkActive="active" class="dashboard__nav-link">
              ⚙️ Notif. Settings
            </a>
          </li>
          <li>
            <a routerLink="/providers" class="dashboard__nav-link">
              🔍 Find a Provider
            </a>
          </li>
        </ul>

        <div class="dashboard__user">
          @if (auth.currentUser(); as user) {
            <span class="dashboard__user-name">{{ user.given_name }} {{ user.family_name }}</span>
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
export class DashboardShellComponent implements OnInit {
  readonly auth        = inject(AuthService);
  readonly store       = inject(DashboardStore);
  readonly notifStore  = inject(NotificationStore);

  ngOnInit(): void {
    this.store.loadAppointments();
    this.store.loadProfile();
    this.notifStore.loadNotifications();
  }
}
