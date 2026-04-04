import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Provider } from '../models/provider.model';
import { PagedResult, ProviderSearchParams } from '../models/provider-search-params.model';

@Injectable({ providedIn: 'root' })
export class ProviderService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiBaseUrl}/providers`;

  search(params: ProviderSearchParams): Observable<PagedResult<Provider>> {
    let httpParams = new HttpParams()
      .set('page', params.page.toString())
      .set('pageSize', params.pageSize.toString());

    if (params.specialty)           httpParams = httpParams.set('specialty', params.specialty);
    if (params.city)                httpParams = httpParams.set('city', params.city);
    if (params.name)                httpParams = httpParams.set('name', params.name);
    if (params.insuranceNetwork)    httpParams = httpParams.set('insuranceNetwork', params.insuranceNetwork);
    if (params.locationType && params.locationType !== 'any')
                                    httpParams = httpParams.set('locationType', params.locationType);
    if (params.acceptsNewPatients != null)
                                    httpParams = httpParams.set('acceptsNewPatients', String(params.acceptsNewPatients));
    if (params.fromDate)            httpParams = httpParams.set('fromDate', params.fromDate);

    return this.#http.get<PagedResult<Provider>>(this.#base, { params: httpParams });
  }

  getById(providerId: string): Observable<Provider> {
    return this.#http.get<Provider>(`${this.#base}/${providerId}`);
  }
}
