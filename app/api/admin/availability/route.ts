import { NextResponse } from "next/server";
import { readJson, validationError } from "@/lib/api";
import { toAdminBooking, withAdmin } from "@/lib/admin-api";
import { affectedBookings, getSettings } from "@/lib/booking/service";
import { prisma } from "@/lib/db";
import { availabilityConfigSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

async function readConfig() {
  const [rules, settings] = await Promise.all([
    prisma.availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] }),
    getSettings(),
  ]);
  return {
    rules: rules.map(({ id, weekday, startMinute, endMinute, active }) => ({ id, weekday, startMinute, endMinute, active })),
    settings: {
      timezone: settings.timezone,
      slotMinutes: settings.slotMinutes,
      minNoticeHours: settings.minNoticeHours,
      horizonDays: settings.horizonDays,
      maxActivePerEmail: settings.maxActivePerEmail,
      cancelCutoffHours: settings.cancelCutoffHours,
      ...(settings.meetingUrl ? { meetingUrl: settings.meetingUrl } : {}),
    },
  };
}

export const GET = withAdmin(async () => NextResponse.json(await readConfig(), { headers: { "Cache-Control": "no-store" } }));

export const PUT = withAdmin(async (req) => {
  const parsed = availabilityConfigSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const { rules, settings } = parsed.data;

  await prisma.$transaction([
    prisma.availabilityRule.deleteMany({}),
    prisma.availabilityRule.createMany({
      data: rules.map(({ weekday, startMinute, endMinute, active }) => ({ weekday, startMinute, endMinute, active })),
    }),
    prisma.bookingSettings.upsert({ where: { id: 1 }, update: settings, create: { id: 1, ...settings } }),
  ]);

  // Never auto-cancel (CLAUDE.md §3.4): report affected bookings instead.
  const now = new Date();
  const affected = await affectedBookings(now);
  return NextResponse.json({
    ...(await readConfig()),
    affectedBookings: await Promise.all(affected.map((b) => toAdminBooking(b, now))),
  });
}, { ownerOnly: true });
