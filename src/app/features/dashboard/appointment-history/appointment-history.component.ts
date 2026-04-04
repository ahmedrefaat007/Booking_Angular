import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { AppointmentTab } from '../models/patient-appointment.model';
import { DashboardStore } from '../dashboard.store';

@Component({
  selector: 'app-appointment-history',
  standalone: true,
  imports: [DatePipe, SpinnerComponent, RouterLink],
  templateUrl: './appointment-history.component.html',
})
export class AppointmentHistoryComponent {
  readonly store = inject(DashboardStore);

  readonly tabs: { id: AppointmentTab; label: string }[] = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past',     label: 'Past' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  get visibleAppointments() {
    const tab = this.store.activeTab();
    if (tab === 'upcoming') return this.store.upcomingAppointments();
    if (tab === 'past')     return this.store.pastAppointments();
    return this.store.cancelledAppointments();
  }

  onCancel(bookingId: string): void {
    this.store.cancelAppointment(bookingId);
  }
}
