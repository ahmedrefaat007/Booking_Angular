export interface ProviderSearchParams {
  specialty?: string;
  city?: string;
  name?: string;
  insuranceNetwork?: string;
  locationType?: 'in-person' | 'telehealth' | 'any';
  acceptsNewPatients?: boolean;
  fromDate?: string; // YYYY-MM-DD
  page: number;
  pageSize: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
