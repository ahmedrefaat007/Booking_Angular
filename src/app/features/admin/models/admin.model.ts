export interface AdminStats {
  totalPatients: number;
  totalProviders: number;
  totalAppointments: number;
  appointmentsByStatus: Record<string, number>;
}

export interface AdminPatient {
  patientId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  registrationDate: string;
}

export interface AdminProvider {
  providerId: string;
  firstName: string;
  lastName: string;
  email: string;
  specialty: string;
  licenseNumber: string;
  acceptsNewPatients: boolean;
}

export interface AdminAppointment {
  bookingId: string;
  patientName: string;
  providerName: string;
  specialty: string;
  startTimeUtc: string;
  status: string;
  locationType: string;
}
