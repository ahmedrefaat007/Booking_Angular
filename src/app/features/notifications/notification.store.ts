import { Injectable, computed, inject, signal } from '@angular/core';
import { Notification, NotificationPreferences, UpdatePreferencesRequest } from './models/notification.model';
import { NotificationService } from './services/notification.service';

interface NotificationState {
  notifications: Notification[];
  preferences: NotificationPreferences | null;
  loading: boolean;
  loadingPreferences: boolean;
  error: string | null;
}

const INITIAL_STATE: NotificationState = {
  notifications: [],
  preferences: null,
  loading: false,
  loadingPreferences: false,
  error: null,
};

@Injectable({ providedIn: 'root' })
export class NotificationStore {
  readonly #svc = inject(NotificationService);
  readonly #state = signal<NotificationState>(INITIAL_STATE);

  // ── Public selectors ─────────────────────────────────────────────────────

  readonly notifications   = computed(() => this.#state().notifications);
  readonly preferences     = computed(() => this.#state().preferences);
  readonly loading         = computed(() => this.#state().loading);
  readonly loadingPreferences = computed(() => this.#state().loadingPreferences);
  readonly error           = computed(() => this.#state().error);

  /** Number of unread notifications — drives badge in the sidebar. */
  readonly unreadCount = computed(
    () => this.#state().notifications.filter(n => !n.isRead).length
  );

  // ── Private helpers ───────────────────────────────────────────────────────

  #patch(partial: Partial<NotificationState>): void {
    this.#state.update(s => ({ ...s, ...partial }));
  }

  // ── Commands ──────────────────────────────────────────────────────────────

  loadNotifications(): void {
    this.#patch({ loading: true, error: null });
    this.#svc.getAll().subscribe({
      next: notifications => this.#patch({ notifications, loading: false }),
      error: ()            => this.#patch({ loading: false, error: 'Failed to load notifications.' }),
    });
  }

  markRead(id: string): void {
    // Optimistic: flip isRead immediately; rollback on error.
    const snapshot = this.#state().notifications;
    this.#patch({
      notifications: snapshot.map(n => n.id === id ? { ...n, isRead: true } : n),
    });
    this.#svc.markRead(id).subscribe({
      error: () => this.#patch({ notifications: snapshot }),
    });
  }

  markAllRead(): void {
    const snapshot = this.#state().notifications;
    this.#patch({
      notifications: snapshot.map(n => ({ ...n, isRead: true })),
    });
    this.#svc.markAllRead().subscribe({
      error: () => this.#patch({ notifications: snapshot }),
    });
  }

  loadPreferences(): void {
    this.#patch({ loadingPreferences: true });
    this.#svc.getPreferences().subscribe({
      next: preferences => this.#patch({ preferences, loadingPreferences: false }),
      error: ()          => this.#patch({ loadingPreferences: false }),
    });
  }

  savePreferences(req: UpdatePreferencesRequest): void {
    this.#svc.updatePreferences(req).subscribe({
      next: preferences => this.#patch({ preferences }),
    });
  }
}
