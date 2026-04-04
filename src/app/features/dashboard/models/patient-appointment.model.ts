import { BookingStatus } from '../../booking/models/booking.model';

export interface PatientAppointment {
  bookingId: string;
  providerName: string;
  specialty: string;
  clinicName: string;
  city: string;
  startTimeUtc: string;
  endTimeUtc: string;
  durationMinutes: number;
  locationType: 'in-person' | 'telehealth';
  status: BookingStatus;
  patientNote?: string;
  teleHealthUrl?: string;
}

export type AppointmentTab = 'upcoming' | 'past' | 'cancelled';
