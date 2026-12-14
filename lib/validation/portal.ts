import { z } from "zod";
import { INSIGHT_CATEGORIES, SERVICE_SLUG_LIST } from "@/content/schemas";
import { companyField, emailField, ENTITY_TYPES, nameField, optionalText, phoneField, SERVICE_SLUGS } from "./common";

/**
 * Client records and notes must never hold SSNs, tax IDs or account numbers (CLAUDE.md §3.5).
 * Those belong in the external client portal. This catches the obvious patterns.
 */
const SENSITIVE_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN / ITIN
  /\b\d{2}-\d{7}\b/, // EIN
  /\b\d{12,19}\b/, // bank / card account numbers
];
export function looksSensitive(text: string): boolean {
  return SENSITIVE_PATTERNS.some((re) => re.test(text));
}
const SENSITIVE_MESSAGE = "This looks like an SSN, tax ID or account number. Keep those in the client portal, not here.";

const safeText = (max: number, min = 1) =>
  z
    .string()
    .trim()
    .min(min, "Required")
    .max(max, `Must be ${max} characters or fewer`)
    .refine((v) => !looksSensitive(v), SENSITIVE_MESSAGE);

const optionalUrl = z
  .union([z.url({ protocol: /^https$/, error: "Use a full https:// link" }), z.literal("")])
  .nullable()
  .optional()
  .transform((v) => (v ? v : null));

export const CLIENT_STATUSES = ["PROSPECT", "ACTIVE", "INACTIVE"] as const;
export const CLIENT_STATUS_LABELS: Record<(typeof CLIENT_STATUSES)[number], string> = {
  PROSPECT: "Prospect",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

export const ACTIVITY_TYPES = ["NOTE", "CALL", "EMAIL", "MEETING"] as const;
export const ACTIVITY_TYPE_LABELS: Record<(typeof ACTIVITY_TYPES)[number], string> = {
  NOTE: "Note",
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
};

export const clientCreateSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  company: companyField,
  entityType: z.enum(ENTITY_TYPES).nullable().optional(),
  services: z.array(z.enum(SERVICE_SLUGS)).max(SERVICE_SLUGS.length).default([]),
  status: z.enum(CLIENT_STATUSES).default("PROSPECT"),
  portalUrl: optionalUrl,
  assignedToId: z.string().nullable().optional(),
});
export type ClientInput = z.input<typeof clientCreateSchema>;

export const clientUpdateSchema = clientCreateSchema.partial();

/** Create a client record from an existing inquiry or booking (prefills from it). */
export const clientFromSourceSchema = z
  .object({ fromInquiryId: z.string().optional(), fromBookingId: z.string().optional() })
  .refine((v) => Boolean(v.fromInquiryId) !== Boolean(v.fromBookingId), "Give exactly one source");

export const activityCreateSchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  body: safeText(4000),
  occurredAt: z.coerce.date().optional(),
});

export const clientListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(CLIENT_STATUSES).optional(),
});

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const insightSaveSchema = z.object({
  title: z.string().trim().min(10, "At least 10 characters").max(120),
  slug: z.string().trim().min(3).max(90).regex(slugRe, "Lowercase letters, numbers and hyphens only"),
  description: z.string().trim().min(50, "At least 50 characters (used in search results)").max(170, "170 characters or fewer"),
  category: z.enum(INSIGHT_CATEGORIES),
  relatedServices: z.array(z.enum(SERVICE_SLUG_LIST)).min(1, "Pick at least one related service").max(3),
  body: z.string().trim().min(200, "The article needs at least 200 characters").max(60_000),
});
export type InsightInput = z.input<typeof insightSaveSchema>;

export const insightActionSchema = insightSaveSchema.partial().extend({
  action: z.enum(["save", "publish", "unpublish"]).default("save"),
});

export const siteSettingsSchema = z.object({
  phone: optionalText(30),
  email: z
    .union([z.email("Enter a valid email"), z.literal("")])
    .optional()
    .transform((v) => (v ? v.toLowerCase() : undefined)),
  hours: optionalText(80),
  announcement: optionalText(200),
  announcementActive: z.boolean().default(false),
  clientPortalUrl: optionalUrl,
});
export type SiteSettingsInput = z.input<typeof siteSettingsSchema>;

export const teamCreateSchema = z.object({
  name: nameField,
  email: emailField,
  role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
  title: optionalText(40),
  notifyBookings: z.boolean().default(true),
});

export const teamUpdateSchema = z
  .object({
    name: nameField.optional(),
    role: z.enum(["ADMIN", "STAFF"]).optional(),
    active: z.boolean().optional(),
    title: optionalText(40).nullable(),
    notifyBookings: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to change");
