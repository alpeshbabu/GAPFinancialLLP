import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { E2E } from "../../playwright.config";
import { decisionTokenFor, generateBookingId, hashToken, manageTokenFor } from "@/lib/booking/tokens";

/** WCAG 2.2 AA scan of the signed-in admin portal (CLAUDE.md §3.8). */
const ROUTES = ["/admin", "/admin/bookings", "/admin/clients", "/admin/inquiries", "/admin/communications", "/admin/insights", "/admin/insights/new", "/admin/availability", "/admin/settings", "/admin/team", "/admin/account"];

test.describe.configure({ mode: "serial" });

let clientId = "";
let reviewUrl = "";
test.beforeAll(async () => {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: E2E.databaseUrl }) });
  const c = await db.client.upsert({ where: { email: "axe@example.com" }, update: {}, create: { email: "axe@example.com", name: "Axe Client", status: "ACTIVE", services: ["PAYROLL"] } });
  clientId = c.id;
  // A pending request so the firm's token-gated review page (/book/review/{id}) and the Requests tab render.
  const id = generateBookingId();
  const slotStart = new Date("2031-01-07T17:00:00.000Z");
  await db.booking.deleteMany({ where: { email: "axe.request@example.com" } });
  await db.booking.create({
    data: { id, slotStart, slotEnd: new Date(slotStart.getTime() + 3_600_000), activeSlotKey: slotStart.toISOString(), status: "PENDING", name: "Axe Request", email: "axe.request@example.com", serviceInterest: "PAYROLL", clientTimezone: "America/Los_Angeles", manageTokenHash: hashToken(manageTokenFor(id)), emailStatus: "SENT" },
  });
  const owner = (await db.user.findUniqueOrThrow({ where: { email: E2E.admin }, select: { id: true } })).id;
  reviewUrl = `/book/review/${id}?u=${owner}&t=${decisionTokenFor(id, owner)}`;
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
  for (const route of [...ROUTES, "/admin/bookings?scope=requests", `/admin/clients/${clientId}`, reviewUrl, `${reviewUrl}&action=decline`]) {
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
