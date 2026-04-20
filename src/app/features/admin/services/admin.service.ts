import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminAppointment, AdminPatient, AdminProvider, AdminStats } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  readonly #http = inject(HttpClient);
  readonly #base = environment.apiBaseUrl;

  getStats(): Observable<AdminStats> {
    return this.#http.get<AdminStats>(`${this.#base}/api/admin/stats`);
  }

  listPatients(page = 1, pageSize = 20): Observable<{ items: AdminPatient[]; totalCount: number }> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    return this.#http.get<{ items: AdminPatient[]; totalCount: number }>(
      `${this.#base}/api/patients`,
      { params },
    );
  }

  listProviders(page = 1, pageSize = 20): Observable<{ items: AdminProvider[]; totalCount: number }> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    return this.#http.get<{ items: AdminProvider[]; totalCount: number }>(
      `${this.#base}/api/providers`,
      { params },
    );
  }

  listAppointments(
    page = 1,
    pageSize = 20,
    status?: string,
  ): Observable<{ items: AdminAppointment[]; totalCount: number }> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (status) params = params.set('status', status);
    return this.#http.get<{ items: AdminAppointment[]; totalCount: number }>(
      `${this.#base}/api/appointments`,
      { params },
    );
  }
}
