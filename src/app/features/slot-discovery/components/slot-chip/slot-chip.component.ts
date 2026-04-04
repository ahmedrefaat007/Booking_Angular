import { Component, input, output } from '@angular/core';
import { Slot } from '../../models/slot.model';

@Component({
  selector: 'app-slot-chip',
  standalone: true,
  template: `
    <button
      type="button"
      class="slot-chip"
      [class.slot-chip--selected]="selected()"
      [class.slot-chip--telehealth]="slot().locationType === 'telehealth'"
      [disabled]="slot().status !== 'available'"
      (click)="clicked.emit(slot())"
      [attr.aria-pressed]="selected()"
      [attr.aria-label]="slot().locationType + ' at ' + formatTime(slot().startTimeUtc)">
      {{ formatTime(slot().startTimeUtc) }}
      @if (slot().locationType === 'telehealth') {
        <span class="slot-chip__icon" aria-hidden="true">📹</span>
      }
    </button>
  `,
  styles: [`
    .slot-chip {
      padding: .375rem .75rem; border: 1.5px solid #cbd5e1; border-radius: 6px;
      font-size: .875rem; font-weight: 500; cursor: pointer; background: #fff;
      color: #1e293b; transition: all 0.15s; white-space: nowrap;
    }
    .slot-chip:hover:not(:disabled) { border-color: #3b82f6; color: #3b82f6; }
    .slot-chip--selected { border-color: #3b82f6; background: #eff6ff; color: #1d4ed8; }
    .slot-chip--telehealth { border-style: dashed; }
    .slot-chip:disabled { opacity: 0.4; cursor: not-allowed; }
    .slot-chip__icon { margin-left: .25rem; }
  `],
})
export class SlotChipComponent {
  readonly slot = input.required<Slot>();
  readonly selected = input(false);
  readonly clicked = output<Slot>();

  formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
