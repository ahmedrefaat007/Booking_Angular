import { Component, input, output } from '@angular/core';
import { Slot, SlotDay } from '../../models/slot.model';
import { SlotChipComponent } from '../slot-chip/slot-chip.component';

@Component({
  selector: 'app-slot-calendar',
  standalone: true,
  imports: [SlotChipComponent],
  template: `
    <div class="slot-calendar">
      @if (days().length === 0) {
        <p class="slot-calendar__empty">No availability in the selected date range.</p>
      }

      @for (day of days(); track day.date) {
        <div class="slot-calendar__day">
          <h4 class="slot-calendar__date">{{ formatDate(day.date) }}</h4>
          <div class="slot-calendar__chips">
            @for (slot of day.slots; track slot.id) {
              <app-slot-chip
                [slot]="slot"
                [selected]="selectedSlotId() === slot.id"
                (clicked)="slotSelected.emit($event)" />
            }
            @if (day.slots.length === 0) {
              <span class="slot-calendar__no-slots">No slots</span>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .slot-calendar { display: flex; flex-direction: column; gap: 1.25rem; }
    .slot-calendar__day { display: flex; flex-direction: column; gap: .5rem; }
    .slot-calendar__date { font-size: .875rem; font-weight: 600; color: #475569; margin: 0; text-transform: uppercase; letter-spacing: .05em; }
    .slot-calendar__chips { display: flex; flex-wrap: wrap; gap: .5rem; }
    .slot-calendar__no-slots, .slot-calendar__empty { font-size: .875rem; color: #94a3b8; }
  `],
})
export class SlotCalendarComponent {
  readonly days = input.required<SlotDay[]>();
  readonly selectedSlotId = input<string | null>(null);
  readonly slotSelected = output<Slot>();

  formatDate(dateStr: string): string {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  }
}
