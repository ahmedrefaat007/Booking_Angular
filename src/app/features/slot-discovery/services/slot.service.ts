import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SlotDay } from '../models/slot.model';

@Injectable({ providedIn: 'root' })
export class SlotService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/slots`;

  /**
   * Fetches availability grouped by date for a given provider.
   * @param providerId  UUID of the provider
   * @param fromDate    YYYY-MM-DD — first day to include (defaults to today)
   * @param days        Number of calendar days to return (1–30)
   */
  getSlots(providerId: string, fromDate: string, days = 7): Observable<SlotDay[]> {
    const params = new HttpParams()
      .set('providerId', providerId)
      .set('fromDate', fromDate)
      .set('days', days.toString());

    return this.#http.get<SlotDay[]>(this.#base, { params });
  }
}
