import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { toAdminBooking, withAdmin } from "@/lib/admin-api";
import { sendBookingCancelled, sendBookingConfirmed, sendBookingDeclined } from "@/lib/booking/notifications";
import { cancelBooking, confirmBooking, declineBooking } from "@/lib/booking/service";
import { findActiveMember } from "@/lib/booking/team";
import { prisma } from "@/lib/db";
import { adminBookingActionSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export const PATCH = withAdmin<{ params: Promise<{ id: string }> }>(async (req, ctx, admin) => {
  const { id } = await ctx.params;
  const parsed = adminBookingActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return apiError(404, "NOT_FOUND", "Booking not found.");
  const now = new Date();
  const { action, reason } = parsed.data;

  // confirm / decline: only PENDING requests. Confirming assigns the consultation to a team member.
  if (action === "confirm" || action === "decline") {
    let assignee: { id: string } | null = null;
    if (action === "confirm") {
      assignee = await findActiveMember(parsed.data.assignedToId ?? admin.userId);
      if (!assignee) return apiError(422, "INVALID_STATE", "Choose an active team member to take this consultation.", { assignedToId: "Not an active team member" });
    }
    const updated = action === "confirm" ? await confirmBooking(id, assignee!.id, now) : await declineBooking(id, reason, now);
    if (!updated) return apiError(422, "INVALID_STATE", "Only pending requests can be confirmed or declined.");
    console.log(JSON.stringify({ level: "info", event: action === "confirm" ? "booking_confirmed" : "booking_declined", bookingId: id, by: "ADMIN", userId: admin.userId, assignedToId: assignee?.id }));
    after(() => (action === "confirm" ? sendBookingConfirmed(id) : sendBookingDeclined(id)));
    return NextResponse.json(await toAdminBooking(updated, now));
  }

  if (action === "cancel") {
    const updated = await cancelBooking(id, "ADMIN", reason, now);
    if (!updated) return apiError(422, "INVALID_STATE", "Only pending or confirmed bookings can be cancelled.");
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
    // activeSlotKey is held only while PENDING/CONFIRMED (CLAUDE.md §3.1); past slots are never re-offered anyway.
    data: { status: action === "complete" ? "COMPLETED" : "NO_SHOW", activeSlotKey: null },
  });
  return NextResponse.json(await toAdminBooking(updated, now));
});
