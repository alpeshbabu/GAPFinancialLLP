/**
 * Pure slot engine (03 §1, §3). No I/O, no clock reads: `now` is injected.
 * Every function here is deterministic and unit tested across DST edges.
 */
import {
  addDays,
  compareLocalDates,
  type LocalDate,
  localDateOf,
  weekdayOf,
  zonedTimeToUtc,
} from "./tz";

export type AvailabilityRuleInput = {
  weekday: number; // 0 = Sunday … 6 = Saturday (firm TZ)
  startMinute: number;
  endMinute: number; // exclusive
  active: boolean;
};

export type Interval = { start: Date; end: Date };

export type SlotSettings = {
  timezone: string;
  slotMinutes: number;
  minNoticeHours: number;
  horizonDays: number;
};

export type SlotState = "available" | "booked";
export type Slot = { start: Date; end: Date; state: SlotState };

export type GenerateSlotsInput = {
  rules: AvailabilityRuleInput[];
  blackouts: Interval[];
  /** ISO UTC strings of slot starts that hold an active (PENDING or CONFIRMED) booking. */
  bookedKeys: Iterable<string>;
  /** Phase 2: external busy time (Google free/busy). */
  busy?: Interval[];
  settings: SlotSettings;
  now: Date;
  /** Inclusive firm-local date range. */
  from: LocalDate;
  to: LocalDate;
};

const HOUR = 60;

export function slotKey(start: Date): string {
  return start.toISOString();
}

function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && a.end > b.start;
}

/** Earliest and latest bookable slot starts for the given clock. */
export function bookingWindow(settings: SlotSettings, now: Date): Interval {
  return {
    start: new Date(now.getTime() + settings.minNoticeHours * 3_600_000),
    end: new Date(now.getTime() + settings.horizonDays * 86_400_000),
  };
}

/** Slot start minutes produced by one rule window: hour-aligned, fully inside the window. */
export function windowSlotMinutes(rule: AvailabilityRuleInput, slotMinutes: number): number[] {
  const out: number[] = [];
  const first = Math.ceil(rule.startMinute / HOUR) * HOUR;
  for (let m = first; m + slotMinutes <= rule.endMinute; m += HOUR) out.push(m);
  return out;
}

export function generateSlots(input: GenerateSlotsInput): Slot[] {
  const { rules, blackouts, settings, now, from, to } = input;
  const busy = input.busy ?? [];
  const booked = new Set(input.bookedKeys);
  const window = bookingWindow(settings, now);
  const blocked = [...blackouts, ...busy];
  const slotMs = settings.slotMinutes * 60_000;

  const byKey = new Map<string, Slot>();
  for (let d = from; compareLocalDates(d, to) <= 0; d = addDays(d, 1)) {
    const wd = weekdayOf(d);
    for (const rule of rules) {
      if (!rule.active || rule.weekday !== wd) continue;
      for (const minute of windowSlotMinutes(rule, settings.slotMinutes)) {
        const start = zonedTimeToUtc(d, minute, settings.timezone);
        if (!start) continue; // non-existent local time (DST gap)
        const end = new Date(start.getTime() + slotMs);
        if (start < window.start || start > window.end) continue;
        const slot: Interval = { start, end };
        if (blocked.some((b) => overlaps(slot, b))) continue;
        const key = slotKey(start);
        if (byKey.has(key)) continue; // overlapping rules → one slot
        byKey.set(key, { start, end, state: booked.has(key) ? "booked" : "available" });
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.start.getTime() - b.start.getTime());
}

export type IsSlotOfferedInput = Omit<GenerateSlotsInput, "from" | "to" | "bookedKeys"> & {
  slotStart: Date;
};

/**
 * Whether `slotStart` is a slot the firm currently offers (availability, alignment,
 * blackout, notice, horizon). Booked state is ignored: the DB unique key handles that.
 */
export function isSlotOffered(input: IsSlotOfferedInput): boolean {
  const { slotStart, settings } = input;
  if (Number.isNaN(slotStart.getTime())) return false;
  const date = localDateOf(slotStart, settings.timezone);
  const slots = generateSlots({ ...input, bookedKeys: [], from: date, to: date });
  const key = slotKey(slotStart);
  return slots.some((s) => slotKey(s.start) === key);
}

/** Active (PENDING or CONFIRMED) bookings that would no longer be offered under new rules/blackouts (R-9). */
export function findAffected<T extends { slotStart: Date }>(
  bookings: T[],
  ctx: Omit<IsSlotOfferedInput, "slotStart" | "now"> & { now: Date },
): T[] {
  // Notice/horizon don't apply to existing bookings: check against a clock far enough back.
  const settings = { ...ctx.settings, minNoticeHours: 0, horizonDays: 100_000 };
  const now = new Date(0);
  return bookings.filter(
    (b) => b.slotStart > ctx.now && !isSlotOffered({ ...ctx, settings, now, slotStart: b.slotStart }),
  );
}
