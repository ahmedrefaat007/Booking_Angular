import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NotificationStore } from '../notification.store';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-notification-history',
  standalone: true,
  imports: [DatePipe, RouterLink, SpinnerComponent],
  template: `
    <section class="notif-history">
      <header class="notif-history__header">
        <h2 class="notif-history__title">Notifications</h2>
        @if (store.unreadCount() > 0) {
          <button class="btn btn--secondary btn--sm" (click)="store.markAllRead()">
            Mark all as read ({{ store.unreadCount() }})
          </button>
        }
      </header>

      @if (store.loading()) {
        <div class="notif-history__loading">
          <app-spinner size="lg" />
        </div>
      } @else if (store.error()) {
        <p class="notif-history__error">{{ store.error() }}</p>
      } @else if (store.notifications().length === 0) {
        <p class="notif-history__empty">You're all caught up — no notifications yet.</p>
      } @else {
        <ul class="notif-history__list">
          @for (notif of store.notifications(); track notif.id) {
            <li
              class="notif-card"
              [class.notif-card--unread]="!notif.isRead"
              (click)="store.markRead(notif.id)"
            >
              <div class="notif-card__body">
                <p class="notif-card__title">{{ notif.title }}</p>
                <p class="notif-card__body-text">{{ notif.body }}</p>
                <time class="notif-card__time">{{ notif.createdAt | date:'medium' }}</time>
              </div>

              @if (notif.relatedBookingId) {
                <a
                  class="notif-card__link"
                  [routerLink]="['/booking', notif.relatedBookingId]"
                  (click)="$event.stopPropagation()"
                >
                  View booking →
                </a>
              }

              @if (!notif.isRead) {
                <span class="notif-card__badge" aria-label="Unread"></span>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class NotificationHistoryComponent implements OnInit {
  readonly store = inject(NotificationStore);

  ngOnInit(): void {
    this.store.loadNotifications();
  }
}
