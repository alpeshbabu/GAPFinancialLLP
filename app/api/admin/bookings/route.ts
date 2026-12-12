import { NextResponse } from "next/server";
import { validationError } from "@/lib/api";
import { toAdminBooking, withAdmin } from "@/lib/admin-api";
import { listAdminBookings } from "@/lib/admin-queries";
import { adminBookingQuerySchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export const GET = withAdmin(async (req) => {
  const parsed = adminBookingQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const now = new Date();
  const rows = await listAdminBookings(parsed.data, now);
  return NextResponse.json(await Promise.all(rows.map((b) => toAdminBooking(b, now))), {
    headers: { "Cache-Control": "no-store" },
  });
});
