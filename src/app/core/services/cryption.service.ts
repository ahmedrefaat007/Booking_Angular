import { Injectable } from '@angular/core';

/**
 * CryptionService — cryptographic utility service.
 *
 * Uses the native Web Crypto API (crypto.randomUUID) — no external library required.
 * This keeps the bundle lean and avoids supply-chain risk from UUID packages.
 *
 * Primary purpose: generate Idempotency-Keys for the Appointment booking flow.
 * The same key must be reused on network retries to prevent double-booking
 * at the .NET Appointment microservice.
 */
@Injectable({ providedIn: 'root' })
export class CryptionService {
  /**
   * Generates a RFC 4122 version 4 UUID suitable for use as an Idempotency-Key.
   * The backend's AppointmentService deduplicates requests by this key.
   */
  generateIdempotencyKey(): string {
    return crypto.randomUUID();
  }
}
