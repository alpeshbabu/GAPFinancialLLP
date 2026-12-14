import "server-only";
import { prisma, isUniqueViolation } from "@/lib/db";
import type { Booking, BookingSettings, BookingStatus } from "@/lib/generated/prisma/client";
import { siteUrl } from "@/lib/api";
import { daysBetween, localDateOf, parseLocalDate, type LocalDate } from "./tz";
import { findAffected, generateSlots, isSlotOffered, slotKey, type Interval } from "./slots";
import { decisionTokenFor, generateBookingId, hashToken, manageTokenFor } from "./tokens";
import type { BookingCreate } from "@/lib/validation/booking";

export const MAX_RANGE_DAYS = 31;

/** Statuses that hold a slot (activeSlotKey set): a client request awaiting the firm, or a confirmed booking. */
export const ACTIVE_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED"];
export function isActiveStatus(status: BookingStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED";
}

export async function getSettings(): Promise<BookingSettings> {
  return (
    (await prisma.bookingSettings.findUnique({ where: { id: 1 } })) ??
    (await prisma.bookingSettings.create({ data: { id: 1 } }))
  );
}

export function meetingUrlFor(settings: Pick<BookingSettings, "meetingUrl">): string | null {
  return settings.meetingUrl || process.env.MEETING_URL || null;
}

async function loadRulesAndBlackouts(range: Interval) {
  const [rules, blackouts] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { active: true } }),
    prisma.blackoutPeriod.findMany({ where: { startsAt: { lt: range.end }, endsAt: { gt: range.start } } }),
  ]);
  return { rules, blackouts: blackouts.map((b) => ({ start: b.startsAt, end: b.endsAt })) };
}

function rangeInterval(from: LocalDate, to: LocalDate): Interval {
  // Generous UTC envelope around firm-local dates (±1 day covers any zone offset).
  return {
    start: new Date(Date.UTC(from.year, from.month - 1, from.day - 1)),
    end: new Date(Date.UTC(to.year, to.month - 1, to.day + 2)),
  };
}

export type AvailabilityResult =
  | { ok: true; body: { timezone: string; slotMinutes: number; generatedAt: string; earliest?: string; latest?: string; slots: { start: string; end: string; state: "available" | "booked" }[] } }
  | { ok: false; message: string };

export async function getAvailability(fromStr: string, toStr: string, now: Date, excludeBookingId?: string): Promise<AvailabilityResult> {
  const from = parseLocalDate(fromStr);
  const to = parseLocalDate(toStr);
  if (!from || !to) return { ok: false, message: "from/to must be valid YYYY-MM-DD dates" };
  const span = daysBetween(from, to);
  if (span < 0) return { ok: false, message: "to must not be before from" };
  if (span + 1 > MAX_RANGE_DAYS) return { ok: false, message: `Range must be ${MAX_RANGE_DAYS} days or fewer` };

  const settings = await getSettings();
  const range = rangeInterval(from, to);
  const [{ rules, blackouts }, booked] = await Promise.all([
    loadRulesAndBlackouts(range),
    prisma.booking.findMany({
      where: {
        status: { in: ACTIVE_STATUSES },
        slotStart: { gte: range.start, lt: range.end },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: { slotStart: true }, // never select booker data (US-7.2)
    }),
  ]);

  const slots = generateSlots({
    rules,
    blackouts,
    bookedKeys: booked.map((b) => slotKey(b.slotStart)),
    settings,
    now,
    from,
    to,
  });
  return {
    ok: true,
    body: {
      timezone: settings.timezone,
      slotMinutes: settings.slotMinutes,
      generatedAt: now.toISOString(),
      earliest: new Date(now.getTime() + settings.minNoticeHours * 3_600_000).toISOString(),
      latest: new Date(now.getTime() + settings.horizonDays * 86_400_000).toISOString(),
      slots: slots.map((s) => ({ start: s.start.toISOString(), end: s.end.toISOString(), state: s.state })),
    },
  };
}

async function slotIsOffered(slotStart: Date, settings: BookingSettings, now: Date): Promise<boolean> {
  const date = localDateOf(slotStart, settings.timezone);
  const { rules, blackouts } = await loadRulesAndBlackouts(rangeInterval(date, date));
  return isSlotOffered({ rules, blackouts, settings, now, slotStart });
}

export function manageUrl(bookingId: string): string {
  return `${siteUrl()}/book/manage/${manageTokenFor(bookingId)}`;
}
export function icsUrl(bookingId: string): string {
  return `${siteUrl()}/api/bookings/${bookingId}/ics?t=${manageTokenFor(bookingId)}`;
}
/** A team member's personal review page for a PENDING request (confirm / decline without signing in). */
export function reviewUrl(bookingId: string, userId: string): string {
  return `${siteUrl()}/book/review/${bookingId}?u=${encodeURIComponent(userId)}&t=${decisionTokenFor(bookingId, userId)}`;
}

export type CreateResult =
  | { ok: true; booking: Booking; meetingUrl: string | null }
  | { ok: false; code: "SLOT_UNAVAILABLE" | "BOOKING_LIMIT" | "SLOT_TAKEN" };

/** 03 §3 booking creation algorithm, steps 3–5. The booking starts as a PENDING request (FR-7/FR-9). */
export async function createBooking(input: BookingCreate, now: Date): Promise<CreateResult> {
  const settings = await getSettings();
  const slotStart = new Date(input.slotStart);

  if (!(await slotIsOffered(slotStart, settings, now))) return { ok: false, code: "SLOT_UNAVAILABLE" };

  const active = await prisma.booking.count({
    where: { email: input.email, status: { in: ACTIVE_STATUSES }, slotStart: { gt: now } },
  });
  if (active >= settings.maxActivePerEmail) return { ok: false, code: "BOOKING_LIMIT" };

  const id = generateBookingId();
  try {
    const booking = await prisma.booking.create({
      data: {
        id,
        slotStart,
        slotEnd: new Date(slotStart.getTime() + settings.slotMinutes * 60_000),
        activeSlotKey: slotKey(slotStart), // UNIQUE → one active booking per slot (NFR-3)
        status: "PENDING",
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        company: input.company ?? null,
        serviceInterest: input.serviceInterest,
        revenueBand: input.revenueBand ?? null,
        entityType: input.entityType ?? null,
        message: input.message ?? null,
        clientTimezone: input.clientTimezone,
        manageTokenHash: hashToken(manageTokenFor(id)),
      },
    });
    return { ok: true, booking, meetingUrl: meetingUrlFor(settings) };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, code: "SLOT_TAKEN" };
    throw err;
  }
}

export async function findByToken(token: string): Promise<Booking | null> {
  if (token.length < 43 || token.length > 64) return null;
  return prisma.booking.findUnique({ where: { manageTokenHash: hashToken(token) } });
}

export function canClientModify(b: Booking, settings: BookingSettings, now: Date): boolean {
  return isActiveStatus(b.status) && b.slotStart.getTime() - now.getTime() > settings.cancelCutoffHours * 3_600_000;
}

export async function cancelBooking(id: string, by: "CLIENT" | "ADMIN", reason: string | undefined, now: Date): Promise<Booking | null> {
  const res = await prisma.booking.updateMany({
    where: { id, status: { in: ACTIVE_STATUSES } },
    data: { status: "CANCELLED", activeSlotKey: null, cancelledAt: now, cancelledBy: by, cancelReason: reason || null },
  });
  if (res.count === 0) return null;
  return prisma.booking.findUnique({ where: { id } });
}

/**
 * A team member confirms a PENDING request (FR-9): the booking is assigned to them and they get the
 * calendar invitation. Null when it is no longer pending (someone else decided first).
 */
export async function confirmBooking(id: string, assignedToId: string, now: Date): Promise<Booking | null> {
  const res = await prisma.booking.updateMany({ where: { id, status: "PENDING" }, data: { status: "CONFIRMED", confirmedAt: now, assignedToId } });
  if (res.count === 0) return null;
  return prisma.booking.findUnique({ where: { id } });
}

/** The firm declines a PENDING request: the slot is released. Null when it is no longer pending. */
export async function declineBooking(id: string, reason: string | undefined, now: Date): Promise<Booking | null> {
  const res = await prisma.booking.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "DECLINED", activeSlotKey: null, declinedAt: now, declineReason: reason || null },
  });
  if (res.count === 0) return null;
  return prisma.booking.findUnique({ where: { id } });
}

export type RescheduleResult =
  | { ok: true; booking: Booking; previous: { slotStart: Date; slotEnd: Date } }
  | { ok: false; code: "SLOT_UNAVAILABLE" | "SLOT_TAKEN" | "INVALID_STATE" };

/** Atomic move: clear the old key, then claim the new one in one transaction (03 §3). */
export async function rescheduleBooking(b: Booking, newStartIso: string, clientTimezone: string | undefined, now: Date): Promise<RescheduleResult> {
  const settings = await getSettings();
  const newStart = new Date(newStartIso);
  if (newStart.getTime() === b.slotStart.getTime()) return { ok: false, code: "SLOT_UNAVAILABLE" };
  if (!(await slotIsOffered(newStart, settings, now))) return { ok: false, code: "SLOT_UNAVAILABLE" };
  try {
    const booking = await prisma.$transaction(async (tx) => {
      const cleared = await tx.booking.updateMany({
        where: { id: b.id, status: { in: ACTIVE_STATUSES } },
        data: { activeSlotKey: null },
      });
      if (cleared.count === 0) throw new InvalidStateError();
      return tx.booking.update({
        where: { id: b.id },
        data: {
          slotStart: newStart,
          slotEnd: new Date(newStart.getTime() + settings.slotMinutes * 60_000),
          activeSlotKey: slotKey(newStart),
          reminderSentAt: null,
          ...(clientTimezone ? { clientTimezone } : {}),
        },
      });
    });
    return { ok: true, booking, previous: { slotStart: b.slotStart, slotEnd: b.slotEnd } };
  } catch (err) {
    if (err instanceof InvalidStateError) return { ok: false, code: "INVALID_STATE" };
    if (isUniqueViolation(err)) return { ok: false, code: "SLOT_TAKEN" };
    throw err;
  }
}

class InvalidStateError extends Error {}

/** Active (PENDING/CONFIRMED) future bookings no longer offered under current rules/blackouts (never auto-cancelled). */
export async function affectedBookings(now: Date): Promise<Booking[]> {
  const settings = await getSettings();
  const [rules, blackouts, upcoming] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { active: true } }),
    prisma.blackoutPeriod.findMany({ where: { endsAt: { gt: now } } }),
    prisma.booking.findMany({ where: { status: { in: ACTIVE_STATUSES }, slotStart: { gt: now } }, orderBy: { slotStart: "asc" } }),
  ]);
  return findAffected(upcoming, {
    rules,
    blackouts: blackouts.map((x) => ({ start: x.startsAt, end: x.endsAt })),
    settings,
    now,
  });
}

/** Monotonic iCalendar SEQUENCE derived from the last update (bumps on every reschedule/cancel). */
export function icsSequence(b: Pick<Booking, "updatedAt" | "createdAt">): number {
  return Math.max(0, Math.floor((b.updatedAt.getTime() - b.createdAt.getTime()) / 1000));
}

