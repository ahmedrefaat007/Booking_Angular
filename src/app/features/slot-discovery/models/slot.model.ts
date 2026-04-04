export type SlotStatus = 'available' | 'locked' | 'booked';

export interface Slot {
  id: string;
  providerId: string;
  startTimeUtc: string;  // ISO 8601
  endTimeUtc: string;
  durationMinutes: number;
  status: SlotStatus;
  locationType: 'in-person' | 'telehealth';
  clinicRoomId?: string;
}

export interface SlotDay {
  date: string; // YYYY-MM-DD
  slots: Slot[];
}
