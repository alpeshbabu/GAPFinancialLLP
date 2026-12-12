import { describe, expect, it } from "vitest";
import { getIndustries, getInsights, getServices, parseContent } from "@/lib/content";
import { serviceFrontmatter } from "@/content/schemas";
import { about, visibleClaims } from "@/content/about";

describe("content validation", () => {
  it("rejects malformed service frontmatter", () => {
    const raw = `---\nslug: payroll\ntitle: Payroll\n---\nBody`;
    expect(() => parseContent(serviceFrontmatter, raw, "bad.mdx")).toThrow(/Invalid frontmatter in bad.mdx/);
  });

  it("loads all 6 services and 7 industries with valid frontmatter", () => {
    expect(getServices().map((s) => s.slug)).toEqual([
      "bookkeeping-monthly-close",
      "payroll",
      "financial-statements",
      "fractional-cfo",
      "tax-planning-preparation",
      "new-entity-setup",
    ]);
    expect(getIndustries()).toHaveLength(7);
    expect(getInsights().length).toBeGreaterThanOrEqual(3);
  });

  it("includes the regulated scope notes", () => {
    const s = Object.fromEntries(getServices().map((x) => [x.slug, x]));
    expect(s["new-entity-setup"].scopeNote).toMatch(/attorney/i);
    expect(s["financial-statements"].scopeNote).toMatch(/audit/i);
  });

  it("never renders unapproved about claims", () => {
    const all = [...about.credentials, ...about.highlights];
    const unapproved = all.filter((c) => !c.approved);
    const visible = [...visibleClaims(about.credentials), ...visibleClaims(about.highlights)];
    for (const c of unapproved) expect(visible).not.toContainEqual(c);
    expect(visible.every((c) => c.approved)).toBe(true);
  });
});
