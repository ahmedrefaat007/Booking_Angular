import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast/toast-container.component';

/**
 * AppComponent — root shell component.
 *
 * Responsibilities:
 * 1. Provides the <router-outlet> that renders the active feature route.
 * 2. Hosts <app-toast-container> — the single global overlay for all notifications.
 *    Placing it here ensures toasts are always visible regardless of which
 *    feature route the user is on.
 *
 * Intentionally minimal. All layout (sidebar, header) lives in feature shells.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  template: `
    <router-outlet />
    <app-toast-container />
  `,
  styles: [],
})
export class AppComponent {}

