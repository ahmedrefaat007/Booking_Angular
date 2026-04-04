import { Component, input } from '@angular/core';

/**
 * SpinnerComponent — reusable loading indicator.
 * Accepts a size input ('sm' | 'md' | 'lg') and an optional label for accessibility.
 * Used everywhere an async operation is in flight.
 */
@Component({
  selector: 'app-spinner',
  standalone: true,
  template: `
    <div
      class="spinner spinner--{{ size() }}"
      role="status"
      [attr.aria-label]="label()">
      <span class="spinner__ring"></span>
      @if (label()) {
        <span class="spinner__label">{{ label() }}</span>
      }
    </div>
  `,
  styles: [`
    .spinner { display: inline-flex; align-items: center; gap: 8px; }
    .spinner__ring {
      display: inline-block;
      border-radius: 50%;
      border: 3px solid rgba(0,0,0,0.1);
      border-top-color: #0056b3;
      animation: spin 0.8s linear infinite;
    }
    .spinner--sm .spinner__ring { width: 16px; height: 16px; }
    .spinner--md .spinner__ring { width: 28px; height: 28px; }
    .spinner--lg .spinner__ring { width: 48px; height: 48px; border-width: 4px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spinner__label { font-size: 0.88rem; color: #6c757d; }
  `],
})
export class SpinnerComponent {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly label = input<string>('Loading...');
}
