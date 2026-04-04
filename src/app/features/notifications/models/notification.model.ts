/**
 * Notification domain model.
 * Mirrors the shape returned by GET /api/notifications.
 */
export interface Notification {
  id: string;
  type: 'appointment_reminder' | 'appointment_confirmed' | 'appointment_cancelled' | 'system';
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;           // ISO-8601
  relatedBookingId?: string;   // optional — for deep-link to booking details
}

/**
 * Persisted notification preferences for the logged-in patient.
 * Stored server-side via PUT /api/notifications/preferences.
 */
export interface NotificationPreferences {
  emailReminders: boolean;
  smsReminders: boolean;
  pushEnabled: boolean;
  reminderHoursBeforeAppt: number;   // e.g. 24, 48
}

/**
 * Payload for PATCH /api/notifications/preferences.
 * Only the fields the user actually changed are sent.
 */
export type UpdatePreferencesRequest = Partial<NotificationPreferences>;
