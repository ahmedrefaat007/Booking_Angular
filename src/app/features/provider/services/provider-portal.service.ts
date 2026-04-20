import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  DefineAvailabilityRequest,
  ProviderAppointment,
  ProviderProfile,
  UpdateProviderProfileRequest,
} from '../models/provider-portal.model';
import { Slot } from '../../slot-discovery/models/slot.model';

@Injectable({ providedIn: 'root' })
export class ProviderPortalService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/api/providers`;

  getProfile(): Observable<ProviderProfile> {
    return this.#http.get<ProviderProfile>(`${this.#base}/me`);
  }

  updateProfile(request: UpdateProviderProfileRequest): Observable<ProviderProfile> {
    return this.#http.patch<ProviderProfile>(`${this.#base}/me`, request);
  }

  defineAvailability(providerId: string, request: DefineAvailabilityRequest): Observable<Slot[]> {
    return this.#http.post<Slot[]>(
      `${this.#base}/${providerId}/availability`,
      request,
    );
  }

  getSlots(providerId: string): Observable<Slot[]> {
    return this.#http.get<Slot[]>(`${this.#base}/${providerId}/slots`);
  }

  getAppointments(providerId: string): Observable<ProviderAppointment[]> {
    return this.#http.get<ProviderAppointment[]>(
      `${environment.apiBaseUrl}/api/appointments/provider/${providerId}`,
    );
  }

  confirmAppointment(bookingId: string): Observable<void> {
    return this.#http.post<void>(
      `${environment.apiBaseUrl}/api/appointments/${bookingId}/confirm`,
      {},
    );
  }

  markNoShow(bookingId: string): Observable<void> {
    return this.#http.post<void>(
      `${environment.apiBaseUrl}/api/appointments/${bookingId}/no-show`,
      {},
    );
  }
}
