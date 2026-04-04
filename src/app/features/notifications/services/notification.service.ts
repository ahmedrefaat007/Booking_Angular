import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Notification, NotificationPreferences, UpdatePreferencesRequest } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/api/notifications`;

  /** Fetch all notifications for the logged-in patient, newest-first. */
  getAll(): Observable<Notification[]> {
    return this.#http.get<Notification[]>(this.#base);
  }

  /** Mark a single notification as read. */
  markRead(id: string): Observable<void> {
    return this.#http.patch<void>(`${this.#base}/${id}/read`, {});
  }

  /** Mark every notification as read in one round-trip. */
  markAllRead(): Observable<void> {
    return this.#http.post<void>(`${this.#base}/mark-all-read`, {});
  }

  /** Fetch the patient's stored notification preferences. */
  getPreferences(): Observable<NotificationPreferences> {
    return this.#http.get<NotificationPreferences>(`${this.#base}/preferences`);
  }

  /**
   * Persist a partial update to the patient's notification preferences.
   * Called from the component after debounce to avoid hammering the API.
   */
  updatePreferences(req: UpdatePreferencesRequest): Observable<NotificationPreferences> {
    return this.#http.patch<NotificationPreferences>(`${this.#base}/preferences`, req);
  }
}
