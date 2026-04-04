import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Provider } from '../../models/provider.model';

@Component({
  selector: 'app-provider-card',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <article class="provider-card" (click)="selected.emit(provider())" role="button" tabindex="0"
             (keydown.enter)="selected.emit(provider())" (keydown.space)="selected.emit(provider())">
      <div class="provider-card__avatar">
        @if (provider().photoUrl) {
          <img [src]="provider().photoUrl" [alt]="provider().firstName + ' ' + provider().lastName" />
        } @else {
          <span class="provider-card__initials">
            {{ provider().firstName.charAt(0) }}{{ provider().lastName.charAt(0) }}
          </span>
        }
      </div>

      <div class="provider-card__body">
        <h3 class="provider-card__name">
          Dr. {{ provider().firstName }} {{ provider().lastName }}
        </h3>
        <p class="provider-card__specialty">{{ provider().specialty }}
          @if (provider().subSpecialty) {
            &nbsp;·&nbsp;{{ provider().subSpecialty }}
          }
        </p>
        <p class="provider-card__clinic">{{ provider().clinicName }}, {{ provider().city }}</p>

        <div class="provider-card__meta">
          <span class="provider-card__rating">
            ★ {{ provider().rating | number:'1.1-1' }} ({{ provider().reviewCount }})
          </span>
          @if (provider().nextAvailableDate) {
            <span class="provider-card__next">
              Next: {{ provider().nextAvailableDate }}
            </span>
          }
          @if (!provider().acceptsNewPatients) {
            <span class="provider-card__badge provider-card__badge--closed">
              Not accepting new patients
            </span>
          }
        </div>
      </div>
    </article>
  `,
  styles: [`
    .provider-card {
      display: flex; gap: 1rem; padding: 1rem; border: 1px solid #e2e8f0;
      border-radius: 8px; cursor: pointer; transition: box-shadow 0.15s;
      background: #fff;
    }
    .provider-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .provider-card:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
    .provider-card__avatar { width: 56px; height: 56px; flex-shrink: 0; }
    .provider-card__avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .provider-card__initials {
      width: 56px; height: 56px; border-radius: 50%; background: #3b82f6;
      color: #fff; display: flex; align-items: center; justify-content: center;
      font-size: 1.25rem; font-weight: 600;
    }
    .provider-card__name { font-size: 1rem; font-weight: 600; margin: 0 0 .25rem; }
    .provider-card__specialty, .provider-card__clinic { font-size: .875rem; color: #64748b; margin: 0 0 .25rem; }
    .provider-card__meta { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: .5rem; }
    .provider-card__rating { font-size: .8125rem; color: #f59e0b; font-weight: 600; }
    .provider-card__next { font-size: .8125rem; color: #059669; }
    .provider-card__badge { font-size: .75rem; padding: .125rem .5rem; border-radius: 999px; }
    .provider-card__badge--closed { background: #fee2e2; color: #991b1b; }
  `],
})
export class ProviderCardComponent {
  readonly provider = input.required<Provider>();
  readonly selected = output<Provider>();
}
