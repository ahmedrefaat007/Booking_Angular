export interface UserProfile {
  sub: string;           // JWT subject — patient ID
  email: string;
  given_name: string;
  family_name: string;
  phone_number?: string;
}
