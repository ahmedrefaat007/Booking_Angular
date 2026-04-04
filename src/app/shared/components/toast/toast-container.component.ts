import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';
import { ToastItemComponent } from './toast-item.component';

/**
 * ToastContainerComponent — renders the global notification overlay.
 * Placed once in AppComponent. Reads the signal from ToastService reactively.
 * Fixed-position in the top-right corner, above all other content (z-index: 9999).
 */
@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [ToastItemComponent],
  template: `
    <div class="toast-container" aria-label="Notifications" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <app-toast-item [toast]="toast" />
      }
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
  `],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
