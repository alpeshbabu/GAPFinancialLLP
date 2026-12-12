import { serviceLabel, firm } from "@/content/site";
import { apiError } from "@/lib/api";
import { findByToken, getSettings, icsSequence, manageUrl, meetingUrlFor } from "@/lib/booking/service";
import { buildIcs } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = new URL(req.url).searchParams.get("t") ?? "";
  const booking = await findByToken(token);
  if (!booking || booking.id !== id) return apiError(404, "NOT_FOUND", "Booking not found.");
  const settings = await getSettings();
  const body = buildIcs({
    uid: booking.id,
    sequence: icsSequence(booking),
    start: booking.slotStart,
    end: booking.slotEnd,
    title: "GAP Financial — free consultation",
    description: `Consultation about ${serviceLabel(booking.serviceInterest)}. Manage: ${manageUrl(booking.id)}`,
    meetingUrl: meetingUrlFor(settings),
    organizerEmail: firm.email,
    cancelled: booking.status === "CANCELLED",
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="gap-financial-consultation.ics"',
      "Cache-Control": "no-store",
    },
  });
}
