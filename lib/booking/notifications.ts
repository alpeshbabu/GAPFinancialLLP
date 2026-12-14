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
import { bookingRecipients, findActiveMember, memberLabel, type TeamMember } from "./team";

function log(event: string, bookingId: string, extra: Record<string, unknown> = {}) {
  // Booking ids only — never PII (CLAUDE.md §3.7).
  console.log(JSON.stringify({ level: "info", event, bookingId, ...extra }));
}

async function assigneeOf(b: Booking): Promise<TeamMember | null> {
  return b.assignedToId ? findActiveMember(b.assignedToId) : null;
}

function emailData(b: Booking, s: BookingSettings, assignee: TeamMember | null = null): BookingEmailData {
  return {
    name: b.name,
    slotStart: b.slotStart,
    slotEnd: b.slotEnd,
    clientTimezone: b.clientTimezone,
    firmTimezone: s.timezone,
    serviceInterest: b.serviceInterest,
    meetingUrl: meetingUrlFor(s),
    manageUrl: manageUrl(b.id),
    advisor: assignee ? memberLabel(assignee) : null,
  };
}

function firmData(b: Booking, s: BookingSettings, assignee: TeamMember | null = null): FirmBookingData {
  return {
    ...emailData(b, s, assignee),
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

function ics(b: Booking, s: BookingSettings, opts: { method?: IcsMethod; attendees?: { name?: string; email: string }[] } = {}) {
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

/** The team's copy: a REQUEST (or CANCEL) addressed to the given members, so it lands on their calendar. */
function teamInvite(b: Booking, s: BookingSettings, members: { name?: string; email: string }[], cancel = false) {
  return ics(b, s, { method: cancel ? "CANCEL" : "REQUEST", attendees: members.map((m) => ({ name: m.name, email: m.email })) });
}

/**
 * Who hears about changes to this booking: the assigned team member once there is one, otherwise
 * everyone who receives booking requests. BOOKING_NOTIFY_EMAILS is only a fallback for an empty team.
 */
async function firmAudience(b: Booking): Promise<{ assignee: TeamMember | null; members: { name?: string; email: string }[] }> {
  const assignee = await assigneeOf(b);
  if (assignee) return { assignee, members: [assignee] };
  const recipients = await bookingRecipients();
  if (recipients.length > 0) return { assignee: null, members: recipients };
  return { assignee: null, members: firmRecipients().map((email) => ({ email })) };
}

async function load(bookingId: string): Promise<[Booking | null, BookingSettings]> {
  return Promise.all([prisma.booking.findUnique({ where: { id: bookingId } }), getSettings()]);
}

async function recordClientEmail(b: Booking, ok: boolean, event: string, attempts?: number) {
  await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: ok ? "SENT" : "FAILED" } });
  log(ok ? `${event}_sent` : `${event}_failed`, b.id, { attempts });
}

/** Every team member on booking alerts gets the request with their own Confirm / Decline link (FR-8, FR-9). */
async function sendTeamRequest(b: Booking, s: BookingSettings, opts: { subject: string; previousStart?: Date }) {
  const recipients = await bookingRecipients();
  if (recipients.length === 0) {
    // Nobody on the team is opted in: fall back to the env addresses with an admin-console link only.
    await sendEmail({
      to: firmRecipients(),
      subject: opts.subject,
      react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: opts.previousStart ? "rescheduled" : "new", previousStart: opts.previousStart }),
      tag: opts.previousStart ? "firm-booking-rescheduled" : "firm-booking-request",
    });
    return;
  }
  await Promise.all(
    recipients.map((m) =>
      sendEmail({
        to: [m.email],
        subject: opts.subject,
        react: opts.previousStart
          ? createElement(FirmBookingNoticeEmail, { b: firmData(b, s), kind: "rescheduled", previousStart: opts.previousStart, reviewUrl: reviewUrl(b.id, m.id), recipientName: m.name })
          : createElement(FirmBookingRequestEmail, { b: firmData(b, s), reviewUrl: reviewUrl(b.id, m.id), recipientName: m.name }),
        tag: opts.previousStart ? "firm-booking-rescheduled" : "firm-booking-request",
      }),
    ),
  );
  log("team_request_sent", b.id, { recipients: recipients.length });
}

/** New PENDING request: "request received" to the client, a personal review link to each team member. */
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
  await sendTeamRequest(b, s, { subject: `New consultation request: ${serviceLabel(b.serviceInterest)}` });
}

/**
 * A team member confirmed: confirmation (+ .ics) to the client, the calendar invitation to that member,
 * and a short "taken" notice to the other members so nobody acts on it twice.
 */
export async function sendBookingConfirmed(bookingId: string): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const { assignee, members } = await firmAudience(b);
  const client = await sendEmail({
    to: [b.email],
    subject: "Your free consultation is confirmed",
    react: createElement(BookingConfirmationEmail, { b: emailData(b, s, assignee) }),
    attachments: [ics(b, s)],
    tag: "booking-confirmation",
  });
  await recordClientEmail(b, client.ok, "booking_email", client.attempts);

  await sendEmail({
    to: members.map((m) => m.email),
    subject: `Consultation confirmed: ${b.name} — ${serviceLabel(b.serviceInterest)}`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s, assignee), kind: "confirmed", recipientName: assignee?.name }),
    attachments: [teamInvite(b, s, members)],
    tag: "firm-booking-confirmed",
  });

  if (assignee) {
    const others = (await bookingRecipients()).filter((m) => m.id !== assignee.id);
    if (others.length > 0) {
      await sendEmail({
        to: others.map((m) => m.email),
        subject: `${assignee.name} is taking the consultation with ${b.name}`,
        react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s, assignee), kind: "claimed", assigneeName: assignee.name }),
        tag: "firm-booking-claimed",
      });
    }
  }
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
  const { assignee, members } = await firmAudience(b);
  await sendEmail({
    to: [b.email],
    subject: "Your consultation was cancelled",
    react: createElement(BookingCancelledEmail, { b: emailData(b, s, assignee), rebookUrl: rebookUrl(b), byFirm }),
    attachments: b.confirmedAt ? [ics(b, s, { method: "CANCEL" })] : undefined,
    tag: "booking-cancelled",
  });
  await sendEmail({
    to: members.map((m) => m.email),
    subject: `Consultation cancelled (${byFirm ? "by firm" : "by client"})`,
    react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s, assignee), kind: "cancelled" }),
    // Only a confirmed booking was ever on a team calendar.
    attachments: b.confirmedAt ? [teamInvite(b, s, members, true)] : undefined,
    tag: "firm-booking-cancelled",
  });
  log("booking_cancel_emails", b.id);
}

export async function sendBookingRescheduled(bookingId: string, previous: { slotStart: Date; slotEnd: Date }): Promise<void> {
  const [b, s] = await load(bookingId);
  if (!b) return;
  const confirmed = b.status === "CONFIRMED";
  const { assignee, members } = await firmAudience(b);
  await sendEmail({
    to: [b.email],
    subject: confirmed ? "Your consultation has a new time" : "Your consultation request has a new time",
    react: createElement(BookingRescheduledEmail, { b: emailData(b, s, assignee), previousStart: previous.slotStart, previousEnd: previous.slotEnd, pending: !confirmed }),
    attachments: confirmed ? [ics(b, s)] : undefined,
    tag: "booking-rescheduled",
  });
  if (confirmed) {
    await sendEmail({
      to: members.map((m) => m.email),
      subject: "Consultation rescheduled",
      react: createElement(FirmBookingNoticeEmail, { b: firmData(b, s, assignee), kind: "rescheduled", previousStart: previous.slotStart }),
      attachments: [teamInvite(b, s, members)],
      tag: "firm-booking-rescheduled",
    });
  } else {
    // Still awaiting a decision: everyone gets their review link again for the new time.
    await sendTeamRequest(b, s, { subject: "Consultation request rescheduled", previousStart: previous.slotStart });
  }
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
      react: createElement(BookingReminderEmail, { b: emailData(b, s, await assigneeOf(b)) }),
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
      react: confirmed
        ? createElement(BookingConfirmationEmail, { b: emailData(b, s, await assigneeOf(b)) })
        : createElement(BookingRequestedEmail, { b: emailData(b, s) }),
      attachments: confirmed ? [ics(b, s)] : undefined,
      tag: confirmed ? "booking-confirmation-retry" : "booking-requested-retry",
    });
    retried++;
    if (r.ok) await prisma.booking.update({ where: { id: b.id }, data: { emailStatus: "SENT" } });
  }
  return { remindersSent, retried };
}
