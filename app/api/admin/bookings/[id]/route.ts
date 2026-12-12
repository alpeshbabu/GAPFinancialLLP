import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { toAdminBooking, withAdmin } from "@/lib/admin-api";
import { sendBookingCancelled } from "@/lib/booking/notifications";
import { cancelBooking } from "@/lib/booking/service";
import { prisma } from "@/lib/db";
import { adminBookingActionSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export const PATCH = withAdmin<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const { id } = await ctx.params;
  const parsed = adminBookingActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return apiError(404, "NOT_FOUND", "Booking not found.");
  const now = new Date();
  const { action, reason } = parsed.data;

  if (action === "cancel") {
    const updated = await cancelBooking(id, "ADMIN", reason, now);
    if (!updated) return apiError(422, "INVALID_STATE", "Only confirmed bookings can be cancelled.");
    console.log(JSON.stringify({ level: "info", event: "booking_cancelled", bookingId: id, by: "ADMIN" }));
    after(() => sendBookingCancelled(id, true));
    return NextResponse.json(await toAdminBooking(updated, now));
  }

  // complete / no_show: only confirmed bookings whose start has passed.
  if (booking.status !== "CONFIRMED" || booking.slotStart > now) {
    return apiError(422, "INVALID_STATE", "Only past confirmed bookings can be marked completed or no-show.");
  }
  const updated = await prisma.booking.update({
    where: { id },
    // activeSlotKey is non-null only while CONFIRMED (CLAUDE.md §3.1); past slots are never re-offered anyway.
    data: { status: action === "complete" ? "COMPLETED" : "NO_SHOW", activeSlotKey: null },
  });
  return NextResponse.json(await toAdminBooking(updated, now));
});
