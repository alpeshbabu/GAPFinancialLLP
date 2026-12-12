import { NextResponse } from "next/server";
import { readJson, validationError } from "@/lib/api";
import { toAdminBooking, withAdmin } from "@/lib/admin-api";
import { affectedBookings } from "@/lib/booking/service";
import { prisma } from "@/lib/db";
import { blackoutCreateSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

const toBlackout = (b: { id: string; startsAt: Date; endsAt: Date; label: string | null }) => ({
  id: b.id,
  startsAt: b.startsAt.toISOString(),
  endsAt: b.endsAt.toISOString(),
  ...(b.label ? { label: b.label } : {}),
});

export const GET = withAdmin(async () => {
  const rows = await prisma.blackoutPeriod.findMany({ where: { endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" } });
  return NextResponse.json(rows.map(toBlackout), { headers: { "Cache-Control": "no-store" } });
});

export const POST = withAdmin(async (req, _ctx, admin) => {
  const parsed = blackoutCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const blackout = await prisma.blackoutPeriod.create({
    data: {
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      label: parsed.data.label || null,
      createdById: admin.userId,
    },
  });
  const now = new Date();
  const affected = (await affectedBookings(now)).filter((b) => b.slotStart < blackout.endsAt && b.slotEnd > blackout.startsAt);
  return NextResponse.json(
    { blackout: toBlackout(blackout), affectedBookings: await Promise.all(affected.map((b) => toAdminBooking(b, now))) },
    { status: 201 },
  );
}, { ownerOnly: true });
