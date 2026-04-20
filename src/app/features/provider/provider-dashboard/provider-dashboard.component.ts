import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ProviderPortalStore } from '../provider-portal.store';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-provider-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, SpinnerComponent],
  template: `
    <div class="p-8 max-w-6xl mx-auto">
      @if (store.loadingProfile()) {
        <app-spinner size="lg" label="Loading…" />
      } @else {
        @let profile = store.profile();
        @if (profile) {
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-800">
            Welcome, Dr. {{ profile.firstName }} {{ profile.lastName }}
          </h1>
          <p class="text-gray-500 mt-1">{{ profile.specialty }}</p>
        </div>

        <!-- Stats row -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div class="card text-center">
            <p class="text-4xl font-bold text-primary">{{ store.todayAppointments().length }}</p>
            <p class="text-gray-600 mt-1">Today's Appointments</p>
          </div>
          <div class="card text-center">
            <p class="text-4xl font-bold text-secondary">{{ store.upcomingAppointments().length }}</p>
            <p class="text-gray-600 mt-1">Upcoming</p>
          </div>
          <div class="card text-center">
            <p class="text-4xl font-bold text-success">{{ store.slots().length }}</p>
            <p class="text-gray-600 mt-1">Available Slots</p>
          </div>
        </div>

        <!-- Today's schedule -->
        <div class="card mb-6">
          <h2 class="text-xl font-semibold mb-4">Today's Schedule</h2>
          @if (store.loadingAppointments()) {
            <app-spinner size="sm" label="Loading appointments…" />
          } @else if (store.todayAppointments().length === 0) {
            <p class="text-gray-500">No appointments scheduled for today.</p>
          } @else {
            <div class="space-y-3">
              @for (apt of store.todayAppointments(); track apt.bookingId) {
                <div class="flex items-center justify-between border-l-4 border-primary pl-4 py-2">
                  <div>
                    <p class="font-semibold">{{ apt.patientName }}</p>
                    <p class="text-sm text-gray-500">
                      {{ apt.startTimeUtc | date:'HH:mm' }} –
                      {{ apt.endTimeUtc | date:'HH:mm' }}
                      · {{ apt.locationType }}
                    </p>
                  </div>
                  <span class="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">
                    {{ apt.status }}
                  </span>
                </div>
              }
            </div>
          }
        </div>

        <!-- Quick actions -->
        <div class="card">
          <h2 class="text-xl font-semibold mb-4">Quick Actions</h2>
          <div class="flex flex-wrap gap-3">
            <a routerLink="/provider/availability" class="btn-primary">Define Availability</a>
            <a routerLink="/provider/appointments" class="btn-secondary">View All Appointments</a>
            <a routerLink="/provider/profile" class="btn-secondary">Edit Profile</a>
          </div>
        </div>
        }
      }
    </div>
  `,
})
export class ProviderDashboardComponent implements OnInit {
  readonly store = inject(ProviderPortalStore);

  ngOnInit(): void {
    this.store.loadAppointments();
    this.store.loadSlots();
  }
}
