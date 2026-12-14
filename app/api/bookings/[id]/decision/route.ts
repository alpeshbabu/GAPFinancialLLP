import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { sendBookingConfirmed, sendBookingDeclined } from "@/lib/booking/notifications";
import { confirmBooking, declineBooking } from "@/lib/booking/service";
import { verifyDecisionToken } from "@/lib/booking/tokens";
import { prisma } from "@/lib/db";
import { decisionSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: "confirmed",
  DECLINED: "declined",
  CANCELLED: "cancelled by the client",
  COMPLETED: "completed",
  NO_SHOW: "marked as a no-show",
};

/** The firm confirms or declines a PENDING request from the review link in its alert email (FR-9). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const parsed = decisionSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  // An unknown or forged token looks exactly like an unknown booking.
  if (!verifyDecisionToken(id, parsed.data.token)) return apiError(404, "NOT_FOUND", "Request not found.");

  const now = new Date();
  const { action, reason } = parsed.data;
  const updated = action === "confirm" ? await confirmBooking(id, now) : await declineBooking(id, reason, now);
  if (!updated) {
    const current = await prisma.booking.findUnique({ where: { id }, select: { status: true } });
    if (!current) return apiError(404, "NOT_FOUND", "Request not found.");
    return apiError(422, "INVALID_STATE", `This request was already ${STATUS_LABEL[current.status] ?? current.status.toLowerCase()}.`);
  }

  console.log(JSON.stringify({ level: "info", event: action === "confirm" ? "booking_confirmed" : "booking_declined", bookingId: id, by: "REVIEW_LINK" }));
  after(() => (action === "confirm" ? sendBookingConfirmed(id) : sendBookingDeclined(id)));
  return NextResponse.json({ id, status: updated.status }, { headers: { "Cache-Control": "no-store" } });
}
