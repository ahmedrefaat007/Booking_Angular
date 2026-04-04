import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PatientAppointment } from '../models/patient-appointment.model';

@Injectable({ providedIn: 'root' })
export class PatientAppointmentService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/patients/me/appointments`;

  getAll(): Observable<PatientAppointment[]> {
    return this.#http.get<PatientAppointment[]>(this.#base);
  }
}
