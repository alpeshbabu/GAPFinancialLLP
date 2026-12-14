import { describe, expect, it } from "vitest";
import { buildIcs } from "@/lib/ics";
import { decisionTokenFor, hashToken, manageTokenFor, verifyDecisionToken } from "@/lib/booking/tokens";
import { bookingCreateSchema } from "@/lib/validation/booking";
import { inquiryCreateSchema } from "@/lib/validation/inquiry";
import { availabilityConfigSchema, blackoutCreateSchema } from "@/lib/validation/admin";
import { serviceEnumFromSlug, serviceSlugFromEnum } from "@/lib/validation/common";
import { formatSlotWithFirm, timeZoneLabel } from "@/lib/format";

describe("ics", () => {
  it("emits DTSTART/DTEND equal to the UTC instants, with a stable UID and SEQUENCE", () => {
    const start = new Date("2027-03-10T17:00:00.000Z");
    const ics = buildIcs({ uid: "bk_123", sequence: 2, start, end: new Date(start.getTime() + 3_600_000), title: "Consult", description: "d", meetingUrl: "https://meet.example.com/x" });
    expect(ics).toContain("DTSTART:20270310T170000Z");
    expect(ics).toContain("DTEND:20270310T180000Z");
    expect(ics).toContain("UID:bk_123@gapfinancial");
    expect(ics).toContain("SEQUENCE:2");
    expect(ics).toContain("METHOD:PUBLISH");
  });
  it("marks cancellations", () => {
    const start = new Date("2027-03-10T17:00:00.000Z");
    const ics = buildIcs({ uid: "bk_1", sequence: 3, start, end: start, title: "t", description: "d", cancelled: true });
    expect(ics).toContain("METHOD:CANCEL");
    expect(ics).toContain("STATUS:CANCELLED");
  });

  it("builds the firm's calendar invitation as METHOD:REQUEST with the firm address as attendee", () => {
    const start = new Date("2027-03-10T17:00:00.000Z");
    const ics = buildIcs({ uid: "bk_2", sequence: 0, start, end: start, title: "t", description: "d", method: "REQUEST", organizerEmail: "firm@example.com", attendees: [{ email: "owner@example.com" }] });
    expect(ics).toContain("METHOD:REQUEST");
    expect(ics).toContain("STATUS:CONFIRMED");
    const unfolded = ics.replace(/\r\n[ \t]/g, ""); // RFC 5545 line folding
    expect(unfolded).toMatch(/ATTENDEE[^\r\n]*mailto:owner@example.com/i);
    expect(unfolded).toMatch(/ORGANIZER[^\r\n]*mailto:firm@example.com/i);
  });
});

describe("manage tokens", () => {
  it("are 43-char base64url, derived per booking, and stored only as a SHA-256 hash", () => {
    process.env.MANAGE_TOKEN_SECRET = "unit-test-secret";
    const a = manageTokenFor("bk_a");
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(manageTokenFor("bk_a")).toBe(a);
    expect(manageTokenFor("bk_b")).not.toBe(a);
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a)).not.toContain(a);
  });

  it("decision tokens are per booking and per team member, distinct from the manage token, and verified in constant time", () => {
    process.env.MANAGE_TOKEN_SECRET = "unit-test-secret";
    const t = decisionTokenFor("bk_a", "user_1");
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(t).not.toBe(manageTokenFor("bk_a"));
    expect(decisionTokenFor("bk_a", "user_2")).not.toBe(t);
    expect(verifyDecisionToken("bk_a", "user_1", t)).toBe(true);
    expect(verifyDecisionToken("bk_b", "user_1", t)).toBe(false);
    expect(verifyDecisionToken("bk_a", "user_2", t)).toBe(false);
    expect(verifyDecisionToken("bk_a", undefined, t)).toBe(false);
    expect(verifyDecisionToken("bk_a", "user_1", undefined)).toBe(false);
    expect(verifyDecisionToken("bk_a", "user_1", "short")).toBe(false);
  });
});

describe("validation", () => {
  const valid = {
    slotStart: "2027-03-10T17:00:00.000Z",
    name: "Pat Example",
    email: "Pat@Example.COM",
    serviceInterest: "PAYROLL",
    clientTimezone: "America/New_York",
    consent: true,
    turnstileToken: "x",
  };

  it("accepts a valid booking and lower-cases the email", () => {
    const r = bookingCreateSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("pat@example.com");
  });

  it.each([
    ["non-UTC slotStart", { slotStart: "2027-03-10T09:00:00-08:00" }],
    ["bad email", { email: "abc" }],
    ["missing consent", { consent: false }],
    ["unknown time zone", { clientTimezone: "Mars/Olympus" }],
    ["unknown service", { serviceInterest: "AUDIT" }],
    ["message too long", { message: "x".repeat(1001) }],
  ])("rejects %s", (_label, patch) => {
    expect(bookingCreateSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it("enforces inquiry message length 20–2000", () => {
    const base = { name: "Lee", email: "lee@example.com", serviceInterest: "OTHER", consent: true, message: "x".repeat(20) };
    expect(inquiryCreateSchema.safeParse(base).success).toBe(true);
    expect(inquiryCreateSchema.safeParse({ ...base, message: "too short" }).success).toBe(false);
    expect(inquiryCreateSchema.safeParse({ ...base, message: "x".repeat(2001) }).success).toBe(false);
  });

  const settings = { timezone: "America/Los_Angeles", slotMinutes: 60, minNoticeHours: 24, horizonDays: 30, maxActivePerEmail: 2, cancelCutoffHours: 12 };
  it("rejects end ≤ start and overlapping windows", () => {
    expect(availabilityConfigSchema.safeParse({ rules: [{ weekday: 1, startMinute: 720, endMinute: 540, active: true }], settings }).success).toBe(false);
    expect(
      availabilityConfigSchema.safeParse({
        rules: [
          { weekday: 1, startMinute: 540, endMinute: 720, active: true },
          { weekday: 1, startMinute: 660, endMinute: 780, active: true },
        ],
        settings,
      }).success,
    ).toBe(false);
    expect(
      availabilityConfigSchema.safeParse({
        rules: [
          { weekday: 1, startMinute: 540, endMinute: 720, active: true },
          { weekday: 1, startMinute: 780, endMinute: 1020, active: true },
        ],
        settings,
      }).success,
    ).toBe(true);
  });

  it("rejects blackouts that end before they start", () => {
    expect(blackoutCreateSchema.safeParse({ startsAt: "2027-04-13T07:00:00Z", endsAt: "2027-04-12T07:00:00Z" }).success).toBe(false);
  });

  it("maps service slugs to enums and back", () => {
    expect(serviceEnumFromSlug("new-entity-setup")).toBe("NEW_ENTITY_SETUP");
    expect(serviceEnumFromSlug("audit")).toBeUndefined();
    expect(serviceSlugFromEnum("TAX_PLANNING_PREPARATION")).toBe("tax-planning-preparation");
  });
});

describe("format", () => {
  it("shows client time with Pacific in parentheses", () => {
    const s = new Date("2027-03-10T17:00:00.000Z");
    const out = formatSlotWithFirm(s, new Date(s.getTime() + 3_600_000), "America/New_York", "America/Los_Angeles");
    expect(out).toContain("12:00 PM – 1:00 PM EST");
    expect(out).toContain("(9:00 AM PST)");
    expect(timeZoneLabel("America/New_York")).toBe("Eastern Time (New York)");
  });
});
