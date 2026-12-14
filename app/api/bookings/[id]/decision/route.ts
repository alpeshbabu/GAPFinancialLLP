import { after, NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { sendBookingConfirmed, sendBookingDeclined } from "@/lib/booking/notifications";
import { confirmBooking, declineBooking } from "@/lib/booking/service";
import { findActiveMember } from "@/lib/booking/team";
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

/**
 * A team member confirms or declines a PENDING request from the personal review link in their alert
 * email (FR-9). Whoever confirms first is assigned the consultation and gets the calendar invitation.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const parsed = decisionSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const { action, reason, userId } = parsed.data;
  // An unknown or forged token, or a deactivated member, looks exactly like an unknown booking.
  if (!verifyDecisionToken(id, userId, parsed.data.token)) return apiError(404, "NOT_FOUND", "Request not found.");
  const member = await findActiveMember(userId);
  if (!member) return apiError(404, "NOT_FOUND", "Request not found.");

  const now = new Date();
  const updated = action === "confirm" ? await confirmBooking(id, member.id, now) : await declineBooking(id, reason, now);
  if (!updated) {
    const current = await prisma.booking.findUnique({ where: { id }, select: { status: true, assignedTo: { select: { name: true } } } });
    if (!current) return apiError(404, "NOT_FOUND", "Request not found.");
    const by = current.status === "CONFIRMED" && current.assignedTo ? ` by ${current.assignedTo.name}` : "";
    return apiError(422, "INVALID_STATE", `This request was already ${STATUS_LABEL[current.status] ?? current.status.toLowerCase()}${by}.`);
  }

  console.log(JSON.stringify({ level: "info", event: action === "confirm" ? "booking_confirmed" : "booking_declined", bookingId: id, by: "REVIEW_LINK", userId: member.id }));
  after(() => (action === "confirm" ? sendBookingConfirmed(id) : sendBookingDeclined(id)));
  return NextResponse.json({ id, status: updated.status, assignedTo: action === "confirm" ? { id: member.id, name: member.name } : undefined }, { headers: { "Cache-Control": "no-store" } });
}
