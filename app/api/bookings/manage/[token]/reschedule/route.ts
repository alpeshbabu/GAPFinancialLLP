import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { toManagedBooking } from "@/lib/booking/managed";
import { sendBookingRescheduled } from "@/lib/booking/notifications";
import { canClientModify, findByToken, getSettings, isActiveStatus, rescheduleBooking } from "@/lib/booking/service";
import { manageRescheduleSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

const MESSAGES = {
  SLOT_UNAVAILABLE: "That time isn't available. Please choose another.",
  SLOT_TAKEN: "Sorry — that time was just booked. Please choose another.",
  INVALID_STATE: "This booking is no longer active.",
} as const;

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const booking = await findByToken(token);
  if (!booking) return apiError(404, "NOT_FOUND", "Booking not found.");

  const parsed = manageRescheduleSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  const now = new Date();
  const settings = await getSettings();
  if (!isActiveStatus(booking.status)) return apiError(422, "INVALID_STATE", MESSAGES.INVALID_STATE);
  if (!canClientModify(booking, settings, now)) {
    return apiError(422, "CUTOFF_PASSED", "It's too close to the start time to change online. Please email us.");
  }

  const result = await rescheduleBooking(booking, parsed.data.slotStart, parsed.data.clientTimezone, now);
  if (!result.ok) return apiError(result.code === "SLOT_TAKEN" ? 409 : 422, result.code, MESSAGES[result.code]);

  console.log(JSON.stringify({ level: "info", event: "booking_rescheduled", bookingId: booking.id }));
  after(() => sendBookingRescheduled(result.booking.id, result.previous));
  return NextResponse.json(toManagedBooking(result.booking, settings, now));
}
