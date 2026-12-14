import { after, NextResponse } from "next/server";
import { apiError, clientIp, readJson, validationError } from "@/lib/api";
import { createBooking, icsUrl, manageUrl } from "@/lib/booking/service";
import { sendBookingRequested } from "@/lib/booking/notifications";
import { BOT_CHECK_MESSAGES, botCheck } from "@/lib/bot-check";
import { rateLimit } from "@/lib/rate-limit";
import { bookingCreateSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

const MESSAGES = {
  SLOT_UNAVAILABLE: "That time isn't available. Please choose another.",
  BOOKING_LIMIT: "You already have the maximum number of upcoming consultations. Use the link in your confirmation email to manage them.",
  SLOT_TAKEN: "Sorry — that time was just booked. Please choose another.",
} as const;

export async function POST(req: Request) {
  const ip = clientIp(req);
  // 1. Rate limit, then the spam checks (honeypot, form-timing token, Turnstile if configured).
  if (!(await rateLimit("bookings", ip))) return apiError(429, "RATE_LIMITED", "Too many attempts, please try again shortly.");

  const body = await readJson(req);
  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  // Honeypot filled → treated as a failed spam check; nothing is stored.
  if (input.website) return apiError(400, "CAPTCHA_FAILED", BOT_CHECK_MESSAGES.invalid);
  const bot = await botCheck("booking", { formToken: input.formToken, turnstileToken: input.turnstileToken, ip });
  if (!bot.ok) {
    console.log(JSON.stringify({ level: "info", event: "spam_check_failed", scope: "booking", reason: bot.reason }));
    return apiError(400, "CAPTCHA_FAILED", bot.message);
  }

  // 3–5. Re-validate slot, per-email limit, insert with unique activeSlotKey.
  const result = await createBooking(input, new Date());
  if (!result.ok) {
    const status = result.code === "SLOT_TAKEN" ? 409 : 422;
    return apiError(status, result.code, MESSAGES[result.code]);
  }

  const { booking, meetingUrl } = result;
  console.log(JSON.stringify({ level: "info", event: "booking_requested", bookingId: booking.id }));
  // 6. Respond, then send emails after the response ("request received" + firm review link).
  after(() => sendBookingRequested(booking.id));

  return NextResponse.json(
    {
      id: booking.id,
      status: booking.status,
      slotStart: booking.slotStart.toISOString(),
      slotEnd: booking.slotEnd.toISOString(),
      ...(meetingUrl ? { meetingUrl } : {}),
      manageUrl: manageUrl(booking.id),
      icsUrl: icsUrl(booking.id),
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
