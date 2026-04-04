export interface PatientProfile {
  patientId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  insuranceProvider?: string;
  insuranceMemberId?: string;
  preferredLanguage?: string;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  insuranceProvider?: string;
  insuranceMemberId?: string;
  preferredLanguage?: string;
}
