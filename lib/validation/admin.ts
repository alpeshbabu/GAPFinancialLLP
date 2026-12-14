import { z } from "zod";
import { isValidTimeZone } from "@/lib/booking/tz";

export const adminBookingQuerySchema = z.object({
  scope: z.enum(["requests", "upcoming", "past", "cancelled"]).default("upcoming"),
  status: z.enum(["PENDING", "CONFIRMED", "DECLINED", "CANCELLED", "COMPLETED", "NO_SHOW"]).optional(),
  q: z.string().trim().max(120).optional(),
});

export const adminBookingActionSchema = z.object({
  action: z.enum(["confirm", "decline", "cancel", "complete", "no_show"]),
  reason: z.string().trim().max(500).optional(),
  /** confirm only: the team member who takes the consultation (defaults to the signed-in admin). */
  assignedToId: z.string().min(1).max(64).optional(),
});

export const availabilityRuleSchema = z
  .object({
    id: z.string().optional(),
    weekday: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
    active: z.boolean(),
  })
  .refine((r) => r.endMinute > r.startMinute, { message: "End time must be after start time", path: ["endMinute"] });

export const bookingSettingsSchema = z.object({
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
  slotMinutes: z.literal(60),
  minNoticeHours: z.number().int().min(0).max(168),
  horizonDays: z.number().int().min(1).max(180),
  maxActivePerEmail: z.number().int().min(1).max(10),
  cancelCutoffHours: z.number().int().min(0).max(72),
  meetingUrl: z
    .union([z.url(), z.literal("")])
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
});

export const availabilityConfigSchema = z
  .object({ rules: z.array(availabilityRuleSchema).max(50), settings: bookingSettingsSchema })
  .superRefine((cfg, ctx) => {
    for (let wd = 0; wd < 7; wd++) {
      const windows = cfg.rules
        .map((r, i) => ({ ...r, i }))
        .filter((r) => r.weekday === wd)
        .sort((a, b) => a.startMinute - b.startMinute);
      for (let k = 1; k < windows.length; k++) {
        if (windows[k].startMinute < windows[k - 1].endMinute) {
          ctx.addIssue({
            code: "custom",
            message: "Windows on the same day must not overlap",
            path: ["rules", windows[k].i, "startMinute"],
          });
        }
      }
    }
  });
export type AvailabilityConfig = z.input<typeof availabilityConfigSchema>;

export const blackoutCreateSchema = z
  .object({
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    label: z.string().trim().max(80).optional(),
  })
  .refine((b) => Date.parse(b.endsAt) > Date.parse(b.startsAt), {
    message: "End must be after start",
    path: ["endsAt"],
  });

export const inquiryStatusSchema = z.object({ status: z.enum(["NEW", "RESPONDED", "ARCHIVED"]) });
