import { describe, expect, it } from "vitest";
import {
  bookingWindow,
  findAffected,
  generateSlots,
  isSlotOffered,
  slotKey,
  windowSlotMinutes,
  type AvailabilityRuleInput,
  type SlotSettings,
} from "@/lib/booking/slots";
import { localDateOf, parseLocalDate, zonedTimeToUtc } from "@/lib/booking/tz";

const TZ = "America/Los_Angeles";
const settings: SlotSettings = { timezone: TZ, slotMinutes: 60, minNoticeHours: 24, horizonDays: 30 };

// Default rules (A3): Mon–Fri 09:00–12:00 and 13:00–17:00 Pacific.
const rules: AvailabilityRuleInput[] = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startMinute: 540, endMinute: 720, active: true },
  { weekday, startMinute: 780, endMinute: 1020, active: true },
]);

const d = (s: string) => parseLocalDate(s)!;
const pt = (date: string, minute: number) => zonedTimeToUtc(d(date), minute, TZ)!;
const fmt = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(date);

// Monday 2027-03-01 10:00 PT
const MONDAY_10 = pt("2027-03-01", 600);

function day(date: string, extra: Partial<Parameters<typeof generateSlots>[0]> = {}) {
  return generateSlots({
    rules,
    blackouts: [],
    bookedKeys: [],
    settings,
    now: MONDAY_10,
    from: d(date),
    to: d(date),
    ...extra,
  });
}

describe("generateSlots", () => {
  it("produces 7 one-hour slots per weekday with default rules", () => {
    const slots = day("2027-03-03"); // Wednesday
    expect(slots).toHaveLength(7);
    expect(slots.map((s) => fmt(s.start, TZ))).toEqual([
      "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
    ]);
    for (const s of slots) {
      expect(s.end.getTime() - s.start.getTime()).toBe(3_600_000);
      expect(s.state).toBe("available");
    }
  });

  it("offers nothing on weekends", () => {
    expect(day("2027-03-06")).toHaveLength(0);
    expect(day("2027-03-07")).toHaveLength(0);
  });

  it("applies minimum notice: no Monday slots, Tuesday only from 10:00", () => {
    expect(day("2027-03-01")).toHaveLength(0);
    const tue = day("2027-03-02");
    expect(tue.map((s) => fmt(s.start, TZ))).toEqual([
      "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
    ]);
  });

  it("applies the horizon", () => {
    const w = bookingWindow(settings, MONDAY_10);
    const all = generateSlots({
      rules, blackouts: [], bookedKeys: [], settings, now: MONDAY_10,
      from: d("2027-03-01"), to: d("2027-05-01"),
    });
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((s) => s.start <= w.end && s.start >= w.start)).toBe(true);
    expect(all.some((s) => s.start > new Date(MONDAY_10.getTime() + 30 * 86_400_000))).toBe(false);
  });

  it("removes slots overlapping a partial blackout", () => {
    const slots = day("2027-03-03", {
      blackouts: [{ start: pt("2027-03-03", 600), end: pt("2027-03-03", 840) }], // 10:00–14:00
    });
    expect(slots.map((s) => fmt(s.start, TZ))).toEqual(["9:00 AM", "2:00 PM", "3:00 PM", "4:00 PM"]);
  });

  it("removes a whole day under a full-day blackout", () => {
    const slots = day("2027-03-03", {
      blackouts: [{ start: pt("2027-03-03", 0), end: pt("2027-03-04", 0) }],
    });
    expect(slots).toHaveLength(0);
  });

  it("removes Phase 2 busy intervals", () => {
    const slots = day("2027-03-03", {
      busy: [{ start: pt("2027-03-03", 780), end: pt("2027-03-03", 900) }], // 13–15
    });
    expect(slots.map((s) => fmt(s.start, TZ))).not.toContain("1:00 PM");
    expect(slots.map((s) => fmt(s.start, TZ))).not.toContain("2:00 PM");
    expect(slots).toHaveLength(5);
  });

  it("marks booked slots without dropping them", () => {
    const key = slotKey(pt("2027-03-03", 600));
    const slots = day("2027-03-03", { bookedKeys: [key] });
    expect(slots).toHaveLength(7);
    expect(slots.find((s) => slotKey(s.start) === key)?.state).toBe("booked");
    expect(slots.filter((s) => s.state === "booked")).toHaveLength(1);
  });

  it("hour-aligns half-hour windows and de-duplicates overlapping rules", () => {
    expect(windowSlotMinutes({ weekday: 1, startMinute: 570, endMinute: 720, active: true }, 60)).toEqual([600, 660]);
    const slots = day("2027-03-03", {
      rules: [
        { weekday: 3, startMinute: 540, endMinute: 720, active: true },
        { weekday: 3, startMinute: 600, endMinute: 780, active: true },
        { weekday: 3, startMinute: 780, endMinute: 900, active: false },
      ],
    });
    expect(slots.map((s) => fmt(s.start, TZ))).toEqual(["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM"]);
  });

  it("keeps 9:00 Pacific across the March DST transition (2nd Sunday of March)", () => {
    // DST starts 2027-03-14. Friday before = PST (UTC-8), Monday after = PDT (UTC-7).
    const fri = day("2027-03-12");
    const mon = day("2027-03-15");
    expect(fri[0].start.toISOString()).toBe("2027-03-12T17:00:00.000Z");
    expect(mon[0].start.toISOString()).toBe("2027-03-15T16:00:00.000Z");
    expect(fmt(mon[0].start, TZ)).toBe("9:00 AM");
  });

  it("keeps 9:00 Pacific across the November DST transition (1st Sunday of November)", () => {
    const now = pt("2027-10-25", 600);
    const before = generateSlots({ rules, blackouts: [], bookedKeys: [], settings, now, from: d("2027-11-05"), to: d("2027-11-05") });
    const after = generateSlots({ rules, blackouts: [], bookedKeys: [], settings, now, from: d("2027-11-08"), to: d("2027-11-08") });
    expect(before[0].start.toISOString()).toBe("2027-11-05T16:00:00.000Z");
    expect(after[0].start.toISOString()).toBe("2027-11-08T17:00:00.000Z");
  });

  it("handles a rule that touches the spring-forward gap", () => {
    const sundayRules: AvailabilityRuleInput[] = [{ weekday: 0, startMinute: 60, endMinute: 240, active: true }];
    const now = pt("2027-03-01", 600);
    const slots = generateSlots({ rules: sundayRules, blackouts: [], bookedKeys: [], settings, now, from: d("2027-03-14"), to: d("2027-03-14") });
    // 1:00 and 3:00 exist; 2:00 does not exist on 2027-03-14 in Los Angeles.
    expect(slots.map((s) => fmt(s.start, TZ))).toEqual(["1:00 AM", "3:00 AM"]);
  });

  it.each([
    ["America/New_York", "12:00 PM"],
    ["America/Chicago", "11:00 AM"],
    ["America/Denver", "10:00 AM"],
    ["America/Phoenix", "10:00 AM"], // AZ: no DST; PDT 9:00 = MST 9:00? March 3 is PST → 10:00 MST
    ["Pacific/Honolulu", "7:00 AM"],
  ])("renders 9:00 Pacific in %s as %s (winter)", (zone, expected) => {
    const [first] = day("2027-03-03");
    expect(fmt(first.start, zone)).toBe(expected);
  });

  it("renders 9:00 PDT as 9:00 in Phoenix during summer", () => {
    const now = pt("2027-07-01", 600);
    const [first] = generateSlots({ rules, blackouts: [], bookedKeys: [], settings, now, from: d("2027-07-07"), to: d("2027-07-07") });
    expect(fmt(first.start, "America/Phoenix")).toBe("9:00 AM");
    expect(fmt(first.start, "Pacific/Honolulu")).toBe("6:00 AM");
  });
});

describe("isSlotOffered", () => {
  const base = { rules, blackouts: [], settings, now: MONDAY_10 };

  it("accepts an available aligned slot", () => {
    expect(isSlotOffered({ ...base, slotStart: pt("2027-03-03", 600) })).toBe(true);
  });

  it("rejects misaligned starts, weekends, lunch, notice, horizon, blackouts and NaN", () => {
    expect(isSlotOffered({ ...base, slotStart: pt("2027-03-03", 630) })).toBe(false);
    expect(isSlotOffered({ ...base, slotStart: pt("2027-03-07", 600) })).toBe(false);
    expect(isSlotOffered({ ...base, slotStart: pt("2027-03-03", 720) })).toBe(false);
    expect(isSlotOffered({ ...base, slotStart: pt("2027-03-02", 540) })).toBe(false);
    expect(isSlotOffered({ ...base, slotStart: pt("2027-04-30", 600) })).toBe(false);
    expect(
      isSlotOffered({
        ...base,
        blackouts: [{ start: pt("2027-03-03", 0), end: pt("2027-03-04", 0) }],
        slotStart: pt("2027-03-03", 600),
      }),
    ).toBe(false);
    expect(isSlotOffered({ ...base, slotStart: new Date("nope") })).toBe(false);
  });
});

describe("findAffected", () => {
  it("lists future bookings outside new rules or inside blackouts, ignoring notice", () => {
    const fridayOnlyMorning = rules.filter((r) => !(r.weekday === 5 && r.startMinute === 780));
    const bookings = [
      { id: "a", slotStart: pt("2027-03-05", 840) }, // Fri 14:00 → affected
      { id: "b", slotStart: pt("2027-03-05", 600) }, // Fri 10:00 → fine
      { id: "c", slotStart: pt("2027-03-01", 840) }, // Mon 14:00, within notice → fine
      { id: "d", slotStart: pt("2027-03-03", 600) }, // Wed in blackout → affected
    ];
    const affected = findAffected(bookings, {
      rules: fridayOnlyMorning,
      blackouts: [{ start: pt("2027-03-03", 0), end: pt("2027-03-04", 0) }],
      settings,
      now: MONDAY_10,
    });
    expect(affected.map((b) => b.id)).toEqual(["a", "d"]);
  });
});

describe("tz helpers", () => {
  it("parses and validates dates", () => {
    expect(parseLocalDate("2027-02-30")).toBeNull();
    expect(parseLocalDate("2027-2-3")).toBeNull();
    expect(localDateOf(new Date("2027-03-04T07:30:00Z"), TZ)).toEqual({ year: 2027, month: 3, day: 3 });
  });
});
