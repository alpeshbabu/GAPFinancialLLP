import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** WCAG 2.2 AA scan of every public route (CLAUDE.md §3.8). */
const ROUTES = [
  "/",
  "/services",
  "/services/payroll",
  "/services/new-entity-setup",
  "/industries",
  "/industries/manufacturing",
  "/about",
  "/insights",
  "/insights/llc-vs-s-corp",
  "/contact",
  "/book",
  "/book/requested",
  "/privacy",
  "/terms",
  "/disclaimer",
  "/accessibility",
  "/admin/sign-in",
  "/admin/forgot-password",
  "/admin/reset-password?token=example",
  "/this-page-does-not-exist",
];

for (const route of ROUTES) {
  test(`axe: ${route}`, async ({ page }) => {
    await page.goto(route);
    if (route === "/book") await expect(page.getByTestId("month-calendar")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .exclude("nextjs-portal") // Next.js dev overlay
      .analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
    expect(summary).toEqual([]);
  });
}
