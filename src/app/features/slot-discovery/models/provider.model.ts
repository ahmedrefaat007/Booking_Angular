export interface Provider {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string;
  subSpecialty?: string;
  clinicName: string;
  clinicAddress: string;
  city: string;
  photoUrl?: string;
  rating: number;
  reviewCount: number;
  acceptsNewPatients: boolean;
  languages: string[];
  insuranceNetworks: string[];
  nextAvailableDate?: string; // ISO date
}
