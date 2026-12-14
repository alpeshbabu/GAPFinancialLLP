import { z } from "zod";
import { isValidTimeZone } from "@/lib/booking/tz";
import {
  ENTITY_TYPES,
  REVENUE_BANDS,
  SERVICE_SLUGS,
  companyField,
  consentField,
  emailField,
  honeypotField,
  nameField,
  optionalText,
  phoneField,
} from "./common";

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;

export const slotStartField = z
  .string()
  .regex(ISO_UTC, "slotStart must be an ISO-8601 UTC instant")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date");

export const timeZoneField = z.string().min(1).max(64).refine(isValidTimeZone, "Unknown time zone");

/** The details step of the booking form (shared by the client form). */
export const bookingDetailsSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  company: companyField,
  serviceInterest: z.enum(SERVICE_SLUGS, { error: "Please choose a topic" }),
  revenueBand: z.enum(REVENUE_BANDS).optional(),
  entityType: z.enum(ENTITY_TYPES).optional(),
  message: optionalText(1000),
  consent: consentField,
  website: honeypotField,
});
export type BookingDetails = z.input<typeof bookingDetailsSchema>;

/** POST /api/bookings body (BookingCreate). */
export const bookingCreateSchema = bookingDetailsSchema.extend({
  slotStart: slotStartField,
  clientTimezone: timeZoneField,
  /** Signed form-timing token from GET /api/form-token (lib/form-token.ts). */
  formToken: z.string().max(256).optional().default(""),
  /** Only checked when Turnstile is configured. */
  turnstileToken: z.string().max(4096).optional().default(""),
});
export type BookingCreate = z.output<typeof bookingCreateSchema>;

export const availabilityQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "from must be YYYY-MM-DD"),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "to must be YYYY-MM-DD"),
  excludeBookingId: z.string().max(64).optional(),
});

export const manageCancelSchema = z.object({ reason: z.string().trim().max(500).optional() });

/** POST /api/bookings/{id}/decision — the firm confirms or declines a PENDING request via its review link. */
export const decisionSchema = z.object({
  /** The team member whose review link this is; the token is bound to them. */
  userId: z.string().min(1).max(64),
  token: z.string().min(43).max(64),
  action: z.enum(["confirm", "decline"]),
  reason: z.string().trim().max(500).optional(),
});
export const manageRescheduleSchema = z.object({ slotStart: slotStartField, clientTimezone: timeZoneField.optional() });
