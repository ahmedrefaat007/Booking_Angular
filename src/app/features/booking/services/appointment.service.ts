import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CryptionService } from '../../../core/services/cryption.service';
import { BookingRequest, BookingResponse, BookingSagaStatus } from '../models/booking.model';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  readonly #http       = inject(HttpClient);
  readonly #cryption   = inject(CryptionService);
  readonly #base       = `${environment.apiBaseUrl}/appointments`;

  book(request: BookingRequest): Observable<BookingResponse> {
    const headers = new HttpHeaders({
      'Idempotency-Key': request.idempotencyKey,
    });
    return this.#http.post<BookingResponse>(this.#base, request, { headers });
  }

  pollStatus(bookingId: string): Observable<BookingSagaStatus> {
    return this.#http.get<BookingSagaStatus>(`${this.#base}/${bookingId}/status`);
  }

  cancel(bookingId: string): Observable<void> {
    const idempotencyKey = this.#cryption.generateIdempotencyKey();
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });
    return this.#http.delete<void>(`${this.#base}/${bookingId}`, { headers });
  }
}
