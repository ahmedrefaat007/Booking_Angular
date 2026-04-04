import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PatientProfile, UpdateProfileRequest } from '../models/patient-profile.model';

@Injectable({ providedIn: 'root' })
export class PatientService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/patients/me`;

  getProfile(): Observable<PatientProfile> {
    return this.#http.get<PatientProfile>(this.#base);
  }

  updateProfile(request: UpdateProfileRequest): Observable<PatientProfile> {
    return this.#http.patch<PatientProfile>(this.#base, request);
  }
}
