import type { APIRequestContext } from "@playwright/test";
import { manageTokenFor, hashToken, generateBookingId } from "@/lib/booking/tokens";
import { issueFormToken, type FormScope } from "@/lib/form-token";
import { db } from "./fixtures";

/** A valid form-timing token that is already old enough to pass the minimum-age check. */
export function agedFormToken(scope: FormScope) {
  return issueFormToken(scope, Date.now() - 10_000);
}

export function bookingBody(slotStart: Date, email = "pat@example.com", extra: Record<string, unknown> = {}) {
  return {
    slotStart: slotStart.toISOString(),
    name: "Pat Example",
    email,
    serviceInterest: "PAYROLL",
    clientTimezone: "America/New_York",
    consent: true,
    formToken: agedFormToken("booking"),
    ...extra,
  };
}

export async function postBooking(request: APIRequestContext, ip: string, body: Record<string, unknown>) {
  return request.post("/api/bookings", { data: body, headers: { "x-forwarded-for": ip } });
}

/** Insert a CONFIRMED booking directly (bypasses notice/horizon, for setup only). */
export async function insertBooking(slotStart: Date, opts: { email?: string; name?: string; status?: "PENDING" | "CONFIRMED" | "CANCELLED"; serviceInterest?: "PAYROLL" | "TAX_PLANNING_PREPARATION" } = {}) {
  const id = generateBookingId();
  const token = manageTokenFor(id);
  const status = opts.status ?? "CONFIRMED";
  await db().booking.create({
    data: {
      id,
      slotStart,
      slotEnd: new Date(slotStart.getTime() + 3_600_000),
      activeSlotKey: status === "CANCELLED" ? null : slotStart.toISOString(),
      status,
      confirmedAt: status === "CONFIRMED" ? new Date() : null,
      name: opts.name ?? "Jordan Client",
      email: opts.email ?? "jordan@example.com",
      serviceInterest: opts.serviceInterest ?? "PAYROLL",
      clientTimezone: "America/Los_Angeles",
      manageTokenHash: hashToken(token),
      emailStatus: "SENT",
    },
  });
  return { id, token };
}

export async function availability(request: APIRequestContext, from: string, to: string) {
  const res = await request.get(`/api/availability?from=${from}&to=${to}`);
  return (await res.json()) as { slots: { start: string; end: string; state: string }[] };
}
