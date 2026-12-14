import "server-only";
import { createElement } from "react";
import {
  BookingCancelledEmail,
  BookingConfirmationEmail,
  BookingDeclinedEmail,
  BookingReminderEmail,
  BookingRequestedEmail,
  BookingRescheduledEmail,
  FirmBookingNoticeEmail,
  FirmBookingRequestEmail,
  type BookingEmailData,
  type FirmBookingData,
} from "@/emails/booking-emails";
import { firm, serviceLabel } from "@/content/site";
import { siteUrl } from "@/lib/api";
import { prisma } from "@/lib/db";
import { firmRecipients, sendEmail } from "@/lib/email";
import type { Booking, BookingSettings } from "@/lib/generated/prisma/client";
import { buildIcs, type IcsMethod } from "@/lib/ics";
import { ENTITY_TYPE_LABELS, REVENUE_BAND_LABELS } from "@/lib/validation/common";
import { ACTIVE_STATUSES, getSettings, icsSequence, manageUrl, meetingUrlFor, reviewUrl } from "./service";

function log(event: string, bookingId: string, extra: Record<string, unknown> = {}) {
  // Booking ids only — never PII (CLAUDE.md §3.7).
  console.log(JSON.stringify({ level: "info", event, bookingId, ...extra }));
}

function emailData(b: Booking, s: BookingSettings): BookingEmailData {
  return {
    name: b.name,
    slotStart: b.slotStart,
    slotEnd: b.slotEnd,
    clientTimezone: b.clientTimezone,
    firmTimezone: s.timezone,
    serviceInterest: b.serviceInterest,
    meetingUrl: meetingUrlFor(s),
    manageUrl: manageUrl(b.id),
  };
}

function firmData(b: Booking, s: BookingSettings): FirmBookingData {
  return {
    ...emailData(b, s),
    id: b.id,
    email: b.email,
    phone: b.phone,
    company: b.company,
    revenueBand: b.revenueBand ? REVENUE_BAND_LABELS[b.revenueBand] : null,
    entityType: b.entityType ? ENTITY_TYPE_LABELS[b.entityType] : null,
    message: b.message,
    adminUrl: `${siteUrl()}/admin/bookings?id=${b.id}`,
  };
}

function rebookUrl(b: Booking): string {
  return `${siteUrl()}/book?service=${b.serviceInterest.toLowerCase().replace(/_/g, "-")}`;
}

function ics(b: Booking, s: BookingSettings, opts: { method?: IcsMethod; attendees?: { email: string }[] } = {}) {
  const method = opts.method ?? "PUBLISH";
  return {
    filename: "gap-financial-consultation.ics",
    contentType: `text/calendar; method=${method}; charset=utf-8`,
    content: buildIcs({
      uid: b.id,
      sequence: icsSequence(b),
      start: b.slotStart,
      end: b.slotEnd,
      title: "GAP Financial — free consultation",
      description: `Consultation about ${serviceLabel(b.serviceInterest)}. Manage: ${manageUrl(b.id)}`,
      meetingUrl: meetingUrlFor(s),
      organizerEmail: firm.email,
      cancelled: method === "CANCEL",
      method,
      attendees: opts.attendees,
    }),
  };
}

/** The firm's copy: a REQUEST (or CANCEL) addressed to BOOKING_NOTIFY_EMAILS, so it lands on their calendar. */
function firmInvite(b: Booking, s: BookingSettings, cancel = false) {
  return ics(b, s, { method: cancel ? "CANCEL" : "REQUEST", attendees: firmRecipients().map((email) => ({ email })) });
}

async function load(bookingId: string): Promise<[Booking | null, BookingSettings]> {
  return Promise.all([prisma.booking.findUnique({ where: { id: bookingId } }), getSettings()]);
}

async function recordClientEmail(b: Booking, ok: boolean, event: string, attempts?: number) {
  await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: ok ? "SENT" : "FAILED" } });
  log(ok ? `${event}_sent` : `${event}_failed`, b.id, { attempts });
}

/** New PENDING request: "request received" to the client, review link (confirm / decline) to the firm. */
export async function sendBookingRequested(bookingId: string): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const client = await sendEmail({
    to: [b.email],
    subject: "We received your consultation request",
    react: createElement(BookingRequestedEmail, { b: emailData(b, s) }),
    tag: "booking-requested",
  });
  await recordClientEmail(b, client.ok, "booking_request_email", client.attempts);

  await sendEmail({
    to: firmRecipients(),
    subject: `New consultation request: ${serviceLabel(b.serviceInterest)}`,
    react: createElement(FirmBookingRequestEmail, { b: firmData(b, s), reviewUrl: reviewUrl(b.id) }),
    tag: "firm-booking-request",
  });
}

/** Firm confirmed: confirmation (+ .ics) to the client, calendar invitation to the firm. */
export async function sendBookingConfirmed(bookingId: string): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const client = await sendEmail({
    to: [b.email],
    subject: "Your free consultation is confirmed",
    react: createElement(BookingConfirmationEmail, { b: emailData(b, s) }),
    attachments: [ics(b, s)],
    tag: "booking-confirmation",
  });
  await recordClientEmail(b, client.ok, "booking_email", client.attempts);

  await sendEmail({
    to: firmRecipients(),
    subject: `Consultation confirmed: ${b.name} — ${serviceLabel(b.serviceInterest)}`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "confirmed" }),
    attachments: [firmInvite(b, s)],
    tag: "firm-booking-confirmed",
  });
}

/** Firm declined: the client is asked to pick another time. */
export async function sendBookingDeclined(bookingId: string): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const client = await sendEmail({
    to: [b.email],
    subject: "About your consultation request",
    react: createElement(BookingDeclinedEmail, { b: emailData(b, s), rebookUrl: rebookUrl(b) }),
    tag: "booking-declined",
  });
  await recordClientEmail(b, client.ok, "booking_declined_email", client.attempts);
}

export async function sendBookingCancelled(bookingId: string, byFirm: boolean): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  await sendEmail({
    to: [b.email],
    subject: "Your consultation was cancelled",
    react: createElement(BookingCancelledEmail, { b: emailData(b, s), rebookUrl: rebookUrl(b), byFirm }),
    attachments: b.confirmedAt ? [ics(b, s, { method: "CANCEL" })] : undefined,
    tag: "booking-cancelled",
  });
  await sendEmail({
    to: firmRecipients(),
    subject: `Consultation cancelled (${byFirm ? "by firm" : "by client"})`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "cancelled" }),
    // Only a confirmed booking was ever on the firm calendar.
    attachments: b.confirmedAt ? [firmInvite(b, s, true)] : undefined,
    tag: "firm-booking-cancelled",
  });
  log("booking_cancel_emails", b.id);
}

export async function sendBookingRescheduled(bookingId: string, previous: { slotStart: Date; slotEnd: Date }): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const confirmed = b.status === "CONFIRMED";
  await sendEmail({
    to: [b.email],
    subject: confirmed ? "Your consultation has a new time" : "Your consultation request has a new time",
    react: createElement(BookingRescheduledEmail, { b: emailData(b, s), previousStart: previous.slotStart, previousEnd: previous.slotEnd, pending: !confirmed }),
    attachments: confirmed ? [ics(b, s)] : undefined,
    tag: "booking-rescheduled",
  });
  await sendEmail({
    to: firmRecipients(),
    subject: confirmed ? "Consultation rescheduled" : "Consultation request rescheduled",
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "rescheduled", previousStart: previous.slotStart, reviewUrl: confirmed ? undefined : reviewUrl(b.id) }),
    attachments: confirmed ? [firmInvite(b, s)] : undefined,
    tag: "firm-booking-rescheduled",
  });
  log("booking_reschedule_emails", b.id);
}

/**
 * Cron: send reminders for CONFIRMED bookings starting within `windowHours` (default 25h, i.e. the
 * 23–25h band for an hourly cron; set REMINDER_WINDOW_HOURS=36 for a daily Hobby cron, R-12),
 * and retry FAILED client emails. Idempotent via reminderSentAt.
 */
export async function runReminders(now: Date): Promise<{ remindersSent: number; retried: number }> {
  const windowHours = Number(process.env.REMINDER_WINDOW_HOURS ?? 25);
  const s = await getSettings();
  const due = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      slotStart: { gt: now, lte: new Date(now.getTime() + windowHours * 3_600_000) },
    },
  });
  let remindersSent = 0;
  for (const b of due) {
    // Claim first so concurrent cron runs can't double-send.
    const claimed = await prisma.booking.updateMany({ where: { id: b.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claimed.count === 0) continue;
    const r = await sendEmail({
      to: [b.email],
      subject: "Reminder: your consultation is tomorrow",
      react: createElement(BookingReminderEmail, { b: emailData(b, s) }),
      tag: "booking-reminder",
    });
    if (r.ok) remindersSent++;
    else await prisma.booking.update({ where: { id: b.id }, data: { reminderSentAt: null } });
    log(r.ok ? "reminder_sent" : "reminder_failed", b.id);
  }

  // Retry the last client email that failed: the confirmation for CONFIRMED, "request received" for PENDING.
  const failed = await prisma.booking.findMany({
    where: { status: { in: ACTIVE_STATUSES }, emailStatus: "FAILED", slotStart: { gt: now } },
  });
  let retried = 0;
  for (const b of failed) {
    const confirmed = b.status === "CONFIRMED";
    const r = await sendEmail({
      to: [b.email],
      subject: confirmed ? "Your free consultation is confirmed" : "We received your consultation request",
      react: confirmed ? createElement(BookingConfirmationEmail, { b: emailData(b, s) }) : createElement(BookingRequestedEmail, { b: emailData(b, s) }),
      attachments: confirmed ? [ics(b, s)] : undefined,
      tag: confirmed ? "booking-confirmation-retry" : "booking-requested-retry",
    });
    retried++;
    if (r.ok) await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: "SENT" } });
  }
  return { remindersSent, retried };
}
