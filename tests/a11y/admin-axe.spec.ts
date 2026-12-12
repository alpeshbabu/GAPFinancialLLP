import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { E2E } from "../../playwright.config";

/** WCAG 2.2 AA scan of the signed-in admin portal (CLAUDE.md §3.8). */
const ROUTES = ["/admin", "/admin/bookings", "/admin/clients", "/admin/inquiries", "/admin/communications", "/admin/insights", "/admin/insights/new", "/admin/availability", "/admin/settings", "/admin/team", "/admin/account"];

test.describe.configure({ mode: "serial" });

let clientId = "";
test.beforeAll(async () => {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: E2E.databaseUrl }) });
  const c = await db.client.upsert({ where: { email: "axe@example.com" }, update: {}, create: { email: "axe@example.com", name: "Axe Client", status: "ACTIVE", services: ["PAYROLL"] } });
  clientId = c.id;
  await db.$disconnect();
});

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill(E2E.admin);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(E2E.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/admin");
}

test("axe: admin portal pages", async ({ page }) => {
  await signIn(page);
  const failures: Record<string, string[]> = {};
  for (const route of [...ROUTES, `/admin/clients/${clientId}`]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .exclude("nextjs-portal")
      .analyze();
    const v = results.violations.map((x) => `${x.id} (${x.impact}): ${x.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
    if (v.length) failures[route] = v;
  }
  expect(failures).toEqual({});
});
