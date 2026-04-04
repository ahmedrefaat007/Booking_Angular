import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { BookingSessionStore } from '../booking-session.store';

@Component({
  selector: 'app-booking-wizard',
  standalone: true,
  imports: [FormsModule, SpinnerComponent, DatePipe, RouterLink],
  templateUrl: './booking-wizard.component.html',
})
export class BookingWizardComponent implements OnInit {
  readonly store  = inject(BookingSessionStore);
  readonly #route = inject(ActivatedRoute);
  readonly #router = inject(Router);

  ngOnInit(): void {
    const slotId     = this.#route.snapshot.queryParamMap.get('slotId');
    const providerId = this.#route.snapshot.queryParamMap.get('providerId');

    if (!slotId || !providerId) {
      this.#router.navigate(['/providers']);
      return;
    }

    this.store.initSession(slotId, providerId);
  }

  onNoteChange(note: string): void {
    this.store.setPatientNote(note);
  }

  onConfirm(): void {
    this.store.confirmBooking();
  }

  onCancel(): void {
    this.store.cancelActiveBooking();
  }

  onBookAgain(): void {
    this.store.reset();
    this.#router.navigate(['/providers']);
  }
}
