import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'conflict' | 'saga-pending';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  /** undefined = manual dismiss only */
  autoDismissMs?: number;
}

const DEFAULT_DURATIONS: Record<ToastType, number | undefined> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  error: 6000,
  conflict: undefined,     // manual dismiss — patient must acknowledge slot conflict
  'saga-pending': undefined, // manual dismiss — saga may take several seconds
};

/**
 * ToastService — global signal-based notification queue.
 *
 * Any service or component can call show() to surface a user-facing message.
 * The ToastContainerComponent in AppComponent reads the toasts signal and renders them.
 * Auto-dismiss is handled here via setTimeout so components stay stateless.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  show(config: Omit<Toast, 'id'>): void {
    const id = crypto.randomUUID();
    const autoDismissMs = config.autoDismissMs ?? DEFAULT_DURATIONS[config.type];

    this.toasts.update(list => {
      // Cap at 3 visible toasts — drop oldest if needed
      const trimmed = list.length >= 3 ? list.slice(1) : list;
      return [...trimmed, { ...config, id, autoDismissMs }];
    });

    if (autoDismissMs !== undefined) {
      setTimeout(() => this.dismiss(id), autoDismissMs);
    }
  }

  dismiss(id: string): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }
}
