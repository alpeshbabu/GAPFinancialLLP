import "server-only";
import type { Booking, BookingSettings } from "@/lib/generated/prisma/client";
import { canClientModify, meetingUrlFor } from "./service";

/** ManagedBooking shape (openapi.yaml). No email/phone — the token holder already knows them. */
export function toManagedBooking(b: Booking, settings: BookingSettings, now: Date) {
  const meetingUrl = meetingUrlFor(settings);
  return {
    id: b.id,
    slotStart: b.slotStart.toISOString(),
    slotEnd: b.slotEnd.toISOString(),
    status: b.status,
    name: b.name,
    serviceInterest: b.serviceInterest,
    ...(meetingUrl ? { meetingUrl } : {}),
    canModify: canClientModify(b, settings, now),
    clientTimezone: b.clientTimezone,
  };
}
export type ManagedBooking = ReturnType<typeof toManagedBooking>;
