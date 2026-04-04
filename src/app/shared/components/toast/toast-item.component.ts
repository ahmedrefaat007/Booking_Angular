import { Component, inject, input } from '@angular/core';
import { ToastService, Toast } from './toast.service';

@Component({
  selector: 'app-toast-item',
  standalone: true,
  template: `
    <div class="toast toast--{{ toast().type }}" role="alert" aria-live="assertive">
      <span class="toast__message">{{ toast().message }}</span>
      <button
        class="toast__close"
        aria-label="Dismiss notification"
        (click)="dismiss()">
        &times;
      </button>
    </div>
  `,
  styles: [`
    .toast {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 8px;
      min-width: 280px;
      max-width: 480px;
      font-size: 0.9rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      animation: slideIn 0.2s ease-out;
    }
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to   { transform: translateX(0);    opacity: 1; }
    }
    .toast--success    { background: #d4edda; color: #155724; border-left: 4px solid #28a745; }
    .toast--error      { background: #f8d7da; color: #721c24; border-left: 4px solid #dc3545; }
    .toast--warning    { background: #fff3cd; color: #856404; border-left: 4px solid #ffc107; }
    .toast--info       { background: #d1ecf1; color: #0c5460; border-left: 4px solid #17a2b8; }
    .toast--conflict   { background: #ffe5b4; color: #7a4100; border-left: 4px solid #fd7e14; }
    .toast--saga-pending { background: #e9d8fd; color: #4a235a; border-left: 4px solid #6f42c1; }
    .toast__message { flex: 1; }
    .toast__close {
      background: none; border: none; cursor: pointer;
      font-size: 1.2rem; margin-left: 12px; opacity: 0.6;
      padding: 0; line-height: 1;
    }
    .toast__close:hover { opacity: 1; }
  `],
})
export class ToastItemComponent {
  readonly toast = input.required<Toast>();
  readonly #toastService = inject(ToastService);

  dismiss(): void {
    this.#toastService.dismiss(this.toast().id);
  }
}
