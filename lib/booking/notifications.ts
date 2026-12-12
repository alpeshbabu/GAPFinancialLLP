import "server-only";
import { createElement } from "react";
import {
  BookingCancelledEmail,
  BookingConfirmationEmail,
  BookingReminderEmail,
  BookingRescheduledEmail,
  FirmBookingNoticeEmail,
  type BookingEmailData,
  type FirmBookingData,
} from "@/emails/booking-emails";
import { firm, serviceLabel } from "@/content/site";
import { siteUrl } from "@/lib/api";
import { prisma } from "@/lib/db";
import { firmRecipients, sendEmail } from "@/lib/email";
import type { Booking, BookingSettings } from "@/lib/generated/prisma/client";
import { buildIcs } from "@/lib/ics";
import { ENTITY_TYPE_LABELS, REVENUE_BAND_LABELS } from "@/lib/validation/common";
import { getSettings, icsSequence, manageUrl, meetingUrlFor } from "./service";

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

function ics(b: Booking, s: BookingSettings, cancelled = false) {
  return {
    filename: "gap-financial-consultation.ics",
    contentType: "text/calendar; charset=utf-8",
    content: buildIcs({
      uid: b.id,
      sequence: icsSequence(b),
      start: b.slotStart,
      end: b.slotEnd,
      title: "GAP Financial — free consultation",
      description: `Consultation about ${serviceLabel(b.serviceInterest)}. Manage: ${manageUrl(b.id)}`,
      meetingUrl: meetingUrlFor(s),
      organizerEmail: firm.email,
      cancelled,
    }),
  };
}

/** Confirmation to client (+ .ics) and notice to firm. Records emailStatus from the client email. */
export async function sendBookingCreated(bookingId: string): Promise<void> {
  const [b, s] = await Promise.all([prisma.booking.findUnique({ where: { id: bookingId } }), getSettings()]);
  if (!b) return;
  const client = await sendEmail({
    to: [b.email],
    subject: "Your free consultation is confirmed",
    react: createElement(BookingConfirmationEmail, { b: emailData(b, s) }),
    attachments: [ics(b, s)],
    tag: "booking-confirmation",
  });
  await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: client.ok ? "SENT" : "FAILED" } });
  log(client.ok ? "booking_email_sent" : "booking_email_failed", b.id, { attempts: client.attempts });

  await sendEmail({
    to: firmRecipients(),
    subject: `New consultation: ${serviceLabel(b.serviceInterest)}`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "new" }),
    tag: "firm-booking-notice",
  });
}

export async function sendBookingCancelled(bookingId: string, byFirm: boolean): Promise<void> {
  const [b, s] = await Promise.all([prisma.booking.findUnique({ where: { id: bookingId } }), getSettings()]);
  if (!b) return;
  await sendEmail({
    to: [b.email],
    subject: "Your consultation was cancelled",
    react: createElement(BookingCancelledEmail, { b: emailData(b, s), rebookUrl: `${siteUrl()}/book?service=${b.serviceInterest.toLowerCase().replace(/_/g, "-")}`, byFirm }),
    attachments: [ics(b, s, true)],
    tag: "booking-cancelled",
  });
  await sendEmail({
    to: firmRecipients(),
    subject: `Consultation cancelled (${byFirm ? "by firm" : "by client"})`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "cancelled" }),
    tag: "firm-booking-cancelled",
  });
  log("booking_cancel_emails", b.id);
}

export async function sendBookingRescheduled(bookingId: string, previous: { slotStart: Date; slotEnd: Date }): Promise<void> {
  const [b, s] = await Promise.all([prisma.booking.findUnique({ where: { id: bookingId } }), getSettings()]);
  if (!b) return;
  await sendEmail({
    to: [b.email],
    subject: "Your consultation has a new time",
    react: createElement(BookingRescheduledEmail, { b: emailData(b, s), previousStart: previous.slotStart, previousEnd: previous.slotEnd }),
    attachments: [ics(b, s)],
    tag: "booking-rescheduled",
  });
  await sendEmail({
    to: firmRecipients(),
    subject: "Consultation rescheduled",
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "rescheduled", previousStart: previous.slotStart }),
    tag: "firm-booking-rescheduled",
  });
  log("booking_reschedule_emails", b.id);
}

/**
 * Cron: send reminders for CONFIRMED bookings starting within `windowHours` (default 25h, i.e. the
 * 23–25h band for an hourly cron; set REMINDER_WINDOW_HOURS=36 for a daily Hobby cron, R-12),
 * and retry FAILED confirmation emails. Idempotent via reminderSentAt.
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

  const failed = await prisma.booking.findMany({
    where: { status: "CONFIRMED", emailStatus: "FAILED", slotStart: { gt: now } },
  });
  let retried = 0;
  for (const b of failed) {
    const r = await sendEmail({
      to: [b.email],
      subject: "Your free consultation is confirmed",
      react: createElement(BookingConfirmationEmail, { b: emailData(b, s) }),
      attachments: [ics(b, s)],
      tag: "booking-confirmation-retry",
    });
    retried++;
    if (r.ok) await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: "SENT" } });
  }
  return { remindersSent, retried };
}
