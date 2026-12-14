import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { toManagedBooking } from "@/lib/booking/managed";
import { sendBookingCancelled } from "@/lib/booking/notifications";
import { canClientModify, cancelBooking, findByToken, getSettings, isActiveStatus } from "@/lib/booking/service";
import { manageCancelSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const booking = await findByToken(token);
  if (!booking) return apiError(404, "NOT_FOUND", "Booking not found.");

  const parsed = manageCancelSchema.safeParse((await readJson(req)) ?? {});
  if (!parsed.success) return validationError(parsed.error);

  const now = new Date();
  const settings = await getSettings();
  if (!isActiveStatus(booking.status)) return apiError(422, "INVALID_STATE", "This booking is no longer active.");
  if (!canClientModify(booking, settings, now)) {
    return apiError(422, "CUTOFF_PASSED", "It's too close to the start time to change online. Please email us.");
  }

  const updated = await cancelBooking(booking.id, "CLIENT", parsed.data.reason, now);
  if (!updated) return apiError(422, "INVALID_STATE", "This booking is no longer active.");
  console.log(JSON.stringify({ level: "info", event: "booking_cancelled", bookingId: booking.id, by: "CLIENT" }));
  after(() => sendBookingCancelled(updated.id, false));
  return NextResponse.json(toManagedBooking(updated, settings, now));
}
