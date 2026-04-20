export interface ProviderProfile {
  providerId: string;
  firstName: string;
  lastName: string;
  email: string;
  specialty: string;
  licenseNumber: string;
  clinicName?: string;
  clinicAddress?: string;
  city?: string;
  bio?: string;
  acceptsNewPatients: boolean;
  languages: string[];
}

export interface UpdateProviderProfileRequest {
  clinicName?: string;
  clinicAddress?: string;
  city?: string;
  bio?: string;
  acceptsNewPatients: boolean;
}

export interface DefineAvailabilityRequest {
  date: string;         // YYYY-MM-DD
  startTime: string;    // HH:mm
  endTime: string;      // HH:mm
  locationType: 'in-person' | 'telehealth';
}

export interface ProviderAppointment {
  bookingId: string;
  patientName: string;
  patientId: string;
  startTimeUtc: string;
  endTimeUtc: string;
  durationMinutes: number;
  locationType: 'in-person' | 'telehealth';
  status: 'draft' | 'confirming' | 'confirmed' | 'pending_saga' | 'failed' | 'cancelled';
  patientNote?: string;
  teleHealthUrl?: string;
}
