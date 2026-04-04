import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { NotificationStore } from '../notification.store';
import { NotificationPreferences, UpdatePreferencesRequest } from '../models/notification.model';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-notification-preferences',
  standalone: true,
  imports: [FormsModule, SpinnerComponent],
  template: `
    <section class="notif-prefs">
      <h2 class="notif-prefs__title">Notification Preferences</h2>

      @if (store.loadingPreferences()) {
        <div class="notif-prefs__loading">
          <app-spinner size="md" />
        </div>
      } @else if (store.preferences()) {
        <form class="notif-prefs__form" (ngSubmit)="$event.preventDefault()">
          <label class="toggle-row">
            <span class="toggle-row__label">Email reminders</span>
            <input
              type="checkbox"
              class="toggle"
              [ngModel]="store.preferences()!.emailReminders"
              (ngModelChange)="onToggle('emailReminders', $event)"
            />
          </label>

          <label class="toggle-row">
            <span class="toggle-row__label">SMS reminders</span>
            <input
              type="checkbox"
              class="toggle"
              [ngModel]="store.preferences()!.smsReminders"
              (ngModelChange)="onToggle('smsReminders', $event)"
            />
          </label>

          <label class="toggle-row">
            <span class="toggle-row__label">Push notifications</span>
            <input
              type="checkbox"
              class="toggle"
              [ngModel]="store.preferences()!.pushEnabled"
              (ngModelChange)="onToggle('pushEnabled', $event)"
            />
          </label>

          <label class="toggle-row">
            <span class="toggle-row__label">Reminder timing (hours before appointment)</span>
            <select
              class="select"
              [ngModel]="store.preferences()!.reminderHoursBeforeAppt"
              (ngModelChange)="onToggle('reminderHoursBeforeAppt', $event)"
            >
              <option [value]="1">1 hour</option>
              <option [value]="2">2 hours</option>
              <option [value]="6">6 hours</option>
              <option [value]="12">12 hours</option>
              <option [value]="24">24 hours</option>
              <option [value]="48">48 hours</option>
            </select>
          </label>

          <p class="notif-prefs__hint">Changes save automatically.</p>
        </form>
      }
    </section>
  `,
})
export class NotificationPreferencesComponent implements OnInit, OnDestroy {
  readonly store = inject(NotificationStore);

  /** Collect partial updates and debounce before persisting. */
  readonly #changes$ = new Subject<UpdatePreferencesRequest>();
  readonly #sub = this.#changes$
    .pipe(debounceTime(500))
    .subscribe(req => this.store.savePreferences(req));

  ngOnInit(): void {
    this.store.loadPreferences();
  }

  ngOnDestroy(): void {
    this.#sub.unsubscribe();
  }

  onToggle(field: keyof NotificationPreferences, value: boolean | number): void {
    this.#changes$.next({ [field]: value } as UpdatePreferencesRequest);
  }
}
