export type BookingStatus =
  | 'draft'
  | 'confirming'
  | 'confirmed'
  | 'pending_saga'
  | 'failed'
  | 'cancelled';

export interface BookingRequest {
  slotId: string;
  providerId: string;
  patientNote?: string;
  idempotencyKey: string;
}

export interface BookingResponse {
  bookingId: string;
  status: BookingStatus;
  slotId: string;
  providerId: string;
  patientId: string;
  startTimeUtc: string;
  endTimeUtc: string;
  clinicName: string;
  providerName: string;
  locationType: 'in-person' | 'telehealth';
  createdAt: string;
}

export interface BookingSagaStatus {
  bookingId: string;
  status: BookingStatus;
  message?: string;
  retryAfterSeconds?: number;
}
