import { readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { test as base, createBdd } from "playwright-bdd";
import type { APIResponse } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { addDays, formatLocalDate, localDateOf, weekdayOf, zonedTimeToUtc, type LocalDate } from "@/lib/booking/tz";
import { E2E } from "../../playwright.config";
import { setUserPassword } from "@/lib/passwords";
import { expect, type Page } from "@playwright/test";

export const FIRM_TZ = "America/Los_Angeles";

let prisma: PrismaClient | null = null;
export function db(): PrismaClient {
  prisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: E2E.databaseUrl }) });
  return prisma;
}

export type CapturedEmail = { to: string[]; subject: string; html: string; text: string; tag: string; attachments: { filename: string; content: string }[] };

export const outbox = {
  dir: path.join(process.cwd(), E2E.outbox),
  clear() {
    rmSync(this.dir, { recursive: true, force: true });
  },
  all(): CapturedEmail[] {
    let files: string[] = [];
    try {
      files = readdirSync(this.dir).filter((f) => f.endsWith(".json")).sort();
    } catch {
      return [];
    }
    return files.map((f) => JSON.parse(readFileSync(path.join(this.dir, f), "utf8")) as CapturedEmail);
  },
  to(email: string, tag?: string) {
    return this.all().filter((m) => m.to.includes(email) && (!tag || m.tag === tag));
  },
  /** Emails are sent after the response (`after()`), so poll briefly. */
  async waitFor(pred: (m: CapturedEmail) => boolean, timeoutMs = 10_000): Promise<CapturedEmail> {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const hit = this.all().find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error("Timed out waiting for email");
  },
};

/** The next given weekday (0=Sun) at least `minDaysAhead` days from today (firm TZ). */
export function nextWeekday(weekday: number, minDaysAhead = 2): LocalDate {
  let d = addDays(localDateOf(new Date(), FIRM_TZ), minDaysAhead);
  while (weekdayOf(d) !== weekday) d = addDays(d, 1);
  return d;
}

export function pacific(d: LocalDate, hour: number, minute = 0): Date {
  return zonedTimeToUtc(d, hour * 60 + minute, FIRM_TZ)!;
}

export const WEEKDAYS: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

type World = {
  ip: string;
  last?: APIResponse;
  lastBody?: unknown;
  responses: APIResponse[];
  bookingId?: string;
  token?: string;
  slotStart?: Date;
  date?: LocalDate;
  email?: string;
  vars: Record<string, unknown>;
};

export const test = base.extend<{ world: World }>({
  world: async ({}, provide) => {
    const ip = `10.${rand()}.${rand()}.${rand()}`;
    await provide({ ip, responses: [], vars: {} });
  },
  // A unique client IP per scenario keeps the per-IP rate limiter independent between scenarios.
  context: async ({ context, world }, provide) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": world.ip });
    await provide(context);
  },
});

function rand() {
  return Math.floor(Math.random() * 250) + 1;
}

export const { Given, When, Then, Before, After } = createBdd(test);

/** Reset mutable data to the seeded defaults before every scenario. */
Before(async () => {
  const p = db();
  await p.booking.deleteMany({});
  await p.inquiry.deleteMany({});
  await p.rateLimitHit.deleteMany({});
  await p.clientActivity.deleteMany({});
  await p.client.deleteMany({});
  await p.insight.deleteMany({});
  await p.siteSettings.deleteMany({});
  // Keep only seeded admins (ADMIN_EMAILS); drop staff created by admin-portal scenarios.
  await p.user.deleteMany({ where: { email: { endsWith: "@staff.test" } } });
  await p.user.updateMany({ data: { active: true, role: "ADMIN", notifyBookings: true } });
  const owner = await p.user.findUnique({ where: { email: E2E.admin } });
  if (owner) await setUserPassword(p, owner.id, E2E.password);
  await p.blackoutPeriod.deleteMany({});
  await p.availabilityRule.deleteMany({});
  await p.availabilityRule.createMany({
    data: [1, 2, 3, 4, 5].flatMap((weekday) => [
      { weekday, startMinute: 540, endMinute: 720, active: true },
      { weekday, startMinute: 780, endMinute: 1020, active: true },
    ]),
  });
  await p.bookingSettings.upsert({
    where: { id: 1 },
    update: { timezone: FIRM_TZ, slotMinutes: 60, minNoticeHours: 24, horizonDays: 30, maxActivePerEmail: 2, cancelCutoffHours: 12 },
    create: { id: 1 },
  });
  outbox.clear();
});

export { formatLocalDate };

/** Sign in through the real form with email + password; lands on the admin overview. */
export async function signInWithPassword(page: Page, email = E2E.admin, password = E2E.password) {
  await page.context().clearCookies();
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/admin");
}
