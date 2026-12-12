import { describe, expect, it } from "vitest";
import { canAccessClient, canPublishInsight, clientScope, teamChangeError } from "@/lib/permissions";
import { activityCreateSchema, clientCreateSchema, insightSaveSchema, looksSensitive, siteSettingsSchema } from "@/lib/validation/portal";

const owner = { userId: "u_owner", role: "ADMIN" as const };
const staff = { userId: "u_staff", role: "STAFF" as const };

describe("client access", () => {
  it("owners see every client; staff only their own", () => {
    expect(canAccessClient(owner, { assignedToId: null })).toBe(true);
    expect(canAccessClient(staff, { assignedToId: "u_staff" })).toBe(true);
    expect(canAccessClient(staff, { assignedToId: "someone_else" })).toBe(false);
    expect(canAccessClient(staff, { assignedToId: null })).toBe(false);
    expect(clientScope(owner)).toEqual({});
    expect(clientScope(staff)).toEqual({ assignedToId: "u_staff" });
  });

  it("only the owner publishes articles", () => {
    expect(canPublishInsight(owner)).toBe(true);
    expect(canPublishInsight(staff)).toBe(false);
  });
});

describe("team changes", () => {
  const target = (o: Partial<{ id: string; role: "ADMIN" | "STAFF"; active: boolean }> = {}) => ({ id: "t", role: "STAFF" as const, active: true, ...o });

  it("staff can't manage the team", () => {
    expect(teamChangeError(staff, target(), { active: false }, 1)).toMatch(/owner/);
  });
  it("nobody can lock themselves out", () => {
    expect(teamChangeError(owner, target({ id: "u_owner", role: "ADMIN" }), { active: false }, 2)).toMatch(/your own/);
    expect(teamChangeError(owner, target({ id: "u_owner", role: "ADMIN" }), { role: "STAFF" }, 2)).toMatch(/your own/);
  });
  it("keeps at least one active owner", () => {
    expect(teamChangeError(owner, target({ role: "ADMIN" }), { role: "STAFF" }, 1)).toMatch(/at least one/);
    expect(teamChangeError(owner, target({ role: "ADMIN" }), { role: "STAFF" }, 2)).toBeNull();
    expect(teamChangeError(owner, target(), { active: false }, 1)).toBeNull();
  });
});

describe("sensitive-data guard", () => {
  it.each(["SSN 123-45-6789", "EIN 12-3456789", "acct 000123456789012"])("rejects %s", (text) => {
    expect(looksSensitive(text)).toBe(true);
    expect(activityCreateSchema.safeParse({ type: "NOTE", body: text }).success).toBe(false);
  });
  it.each(["Call back at (909) 223-4644", "Revenue about $2,400,000 in 2025", "Q3 close due 10/15/2026"])("allows %s", (text) => {
    expect(looksSensitive(text)).toBe(false);
  });
});

describe("portal validation", () => {
  it("normalises client email and requires https portal links", () => {
    const ok = clientCreateSchema.parse({ name: "Dana Ortiz", email: "Dana@Example.com", portalUrl: "https://portal.example.com/c/1" });
    expect(ok.email).toBe("dana@example.com");
    expect(ok.status).toBe("PROSPECT");
    expect(clientCreateSchema.safeParse({ name: "Dana Ortiz", email: "d@example.com", portalUrl: "http://insecure.example.com" }).success).toBe(false);
    expect(clientCreateSchema.parse({ name: "Dana Ortiz", email: "d@example.com", portalUrl: "" }).portalUrl).toBeNull();
  });

  it("validates articles like file-based insights", () => {
    const base = {
      title: "Year-end payroll checklist",
      slug: "year-end-payroll-checklist",
      description: "Everything to reconcile before W-2s go out: wages, withholding, benefits and state filings, in one list.",
      category: "payroll",
      relatedServices: ["payroll"],
      body: "x ".repeat(150),
    };
    expect(insightSaveSchema.safeParse(base).success).toBe(true);
    expect(insightSaveSchema.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false);
    expect(insightSaveSchema.safeParse({ ...base, relatedServices: [] }).success).toBe(false);
    expect(insightSaveSchema.safeParse({ ...base, category: "crypto" }).success).toBe(false);
  });

  it("blank site settings fall back to defaults", () => {
    const s = siteSettingsSchema.parse({ phone: "", email: "", hours: "", announcement: "", announcementActive: true, clientPortalUrl: "" });
    expect(s).toMatchObject({ phone: undefined, email: undefined, clientPortalUrl: null });
  });
});
