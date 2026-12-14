import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { generateSlots } from "@/lib/booking/slots";
import { addDays, formatLocalDate, localDateOf, type LocalDate } from "@/lib/booking/tz";
import { db, FIRM_TZ, Given, nextWeekday, outbox, pacific, Then, When, WEEKDAYS, type CapturedEmail } from "./fixtures";
import { availability, bookingBody, insertBooking, ownerId, postBooking, upsertStaff, userIdByEmail } from "./helpers";
import { decisionTokenFor } from "@/lib/booking/tokens";

// ── page helpers ──

/** Scenarios may swap in a page with a different browser time zone. */
function pg(world: { vars: Record<string, unknown> }, page: Page): Page {
  return (world.vars.page as Page | undefined) ?? page;
}

async function openBookOn(page: Page, date: LocalDate, path = "/book") {
  await page.goto(path);
  await expect(page.getByTestId("month-calendar")).toBeVisible();
  const key = formatLocalDate(date);
  for (let i = 0; i < 3 && (await page.locator(`[data-date="${key}"]`).count()) === 0; i++) {
    await page.getByRole("button", { name: "Next month" }).click();
  }
  // Days without openings are aria-disabled (still focusable/announced); force past actionability.
  await page.locator(`[data-date="${key}"]`).click({ force: true });
  await expect(page.getByTestId("slot-list").or(page.getByTestId("empty-day"))).toBeVisible();
}

async function fillDetails(page: Page, opts: { name?: string; email?: string; service?: string } = {}) {
  await page.getByLabel("Name").fill(opts.name ?? "Pat Example");
  await page.getByLabel("Email").fill(opts.email ?? "pat@example.com");
  if (opts.service) await page.getByLabel("What would you like to discuss?").selectOption(opts.service);
  else if (!(await page.getByLabel("What would you like to discuss?").inputValue())) await page.getByLabel("What would you like to discuss?").selectOption("PAYROLL");
  await page.getByRole("checkbox", { name: /I agree to be contacted/ }).check();
}

async function selectSlotAndContinue(page: Page, slotStart: Date) {
  await page.locator(`[data-start="${slotStart.toISOString()}"]`).click();
  await page.getByRole("button", { name: "Continue" }).first().click();
  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
}

async function confirmBooking(page: Page, world: { vars: Record<string, unknown> }) {
  const [res] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/bookings") && r.request().method() === "POST"),
    page.getByRole("button", { name: "Confirm booking" }).click(),
  ]);
  world.vars.status = res.status();
  world.vars.json = await res.json().catch(() => null);
}

const nextTuesday = () => nextWeekday(WEEKDAYS.Tuesday);

// ── Background ──
Given("the firm time zone is {string}", async ({}, tz: string) => {
  expect((await db().bookingSettings.findUnique({ where: { id: 1 } }))?.timezone).toBe(tz);
});
Given("availability is Monday to Friday 09:00-12:00 and 13:00-17:00", async () => {
  expect(await db().availabilityRule.count({ where: { active: true } })).toBe(10);
});
Given("minimum notice is {int} hours and the horizon is {int} days", async ({}, notice: number, horizon: number) => {
  const s = await db().bookingSettings.findUnique({ where: { id: 1 } });
  expect([s?.minNoticeHours, s?.horizonDays]).toEqual([notice, horizon]);
});

// ── US-7.1 ──
Given("there are no bookings", async () => {
  expect(await db().booking.count()).toBe(0);
});

Given("my browser time zone is {string}", async ({ browser, world }, tz: string) => {
  const ctx = await browser.newContext({ timezoneId: tz, baseURL: "http://localhost:3100", extraHTTPHeaders: { "x-forwarded-for": world.ip } });
  world.vars.page = await ctx.newPage();
});

When("I open {string} and select next Tuesday", async ({ page, world }, path: string) => {
  await openBookOn(pg(world, page), nextTuesday(), path);
});

When("I view slots for next Tuesday", async ({ page, world }) => {
  await openBookOn(pg(world, page), nextTuesday());
});

When("I view Tuesday", async ({ page, world }) => {
  await openBookOn(pg(world, page), nextTuesday());
});

Then(/^I see (\d+) available slots: (.+)$/, async ({ page, world }, n: string, list: string) => {
  const expected = [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const slots = pg(world, page).getByTestId("slot-list").locator('[role="radio"][data-state="available"]');
  await expect(slots).toHaveCount(Number(n));
  expect((await slots.locator(".slot-time").allTextContents()).map((t) => t.trim())).toEqual(expected);
});

Then("the 09:00 Pacific slot is labelled {string}", async ({ page, world }, label: string) => {
  const start = pacific(nextTuesday(), 9).toISOString();
  await expect(pg(world, page).locator(`[data-start="${start}"] .slot-time`)).toHaveText(label);
});

Then("the page states times are shown in Eastern Time", async ({ page, world }) => {
  await expect(pg(world, page).getByTestId("timezone-label")).toContainText("Eastern Time");
});

Given("the current time is Monday 10:00 Pacific", async ({ world }) => {
  const monday = nextWeekday(WEEKDAYS.Monday, 0);
  world.date = monday;
  world.vars.now = pacific(monday, 10);
});

When("I view Monday and Tuesday", async ({ world }) => {
  // Notice is enforced by the pure slot engine with an injected clock (03 §1).
  const rules = await db().availabilityRule.findMany();
  const settings = (await db().bookingSettings.findUnique({ where: { id: 1 } }))!;
  const gen = (d: LocalDate) => generateSlots({ rules, blackouts: [], bookedKeys: [], settings, now: world.vars.now as Date, from: d, to: d });
  world.vars.monday = gen(world.date!);
  world.vars.tuesday = gen(addDays(world.date!, 1));
});

Then("no Monday slots are shown", async ({ world }) => {
  expect(world.vars.monday).toEqual([]);
});

Then("Tuesday slots before 10:00 Pacific are not shown", async ({ world }) => {
  const tue = world.vars.tuesday as { start: Date }[];
  const cutoff = pacific(addDays(world.date!, 1), 10);
  expect(tue.length).toBeGreaterThan(0);
  expect(tue.every((s) => s.start >= cutoff)).toBe(true);
});

Given("a blackout covers next Wednesday", async ({ world }) => {
  const wed = nextWeekday(WEEKDAYS.Wednesday);
  world.date = wed;
  await db().blackoutPeriod.create({ data: { startsAt: pacific(wed, 0), endsAt: pacific(addDays(wed, 1), 0), label: "E2E" } });
});

When("I view the calendar", async ({ page, world }) => {
  await openBookOn(page, world.date!);
});

Then("next Wednesday is muted and shows {string}", async ({ page, world }, text: string) => {
  const cell = page.locator(`[data-date="${formatLocalDate(world.date!)}"]`);
  await expect(cell).toHaveAttribute("data-available", "false");
  await expect(cell).toHaveAttribute("aria-label", new RegExp(text, "i"));
});

// ── US-7.2 ──
Given("the Tuesday 10:00 Pacific slot has a confirmed booking", async ({ world }) => {
  world.slotStart = pacific(nextTuesday(), 10);
  await insertBooking(world.slotStart, { name: "Secret Booker", email: "secret.booker@example.com" });
});

Then("the {string} slot is gray with a strikethrough and the label {string}", async ({ page, world }, time: string, label: string) => {
  const slot = page.locator(`[data-start="${world.slotStart!.toISOString()}"]`);
  await expect(slot).toHaveAttribute("data-state", "booked");
  await expect(slot.locator(".slot-time")).toHaveText(time);
  await expect(slot).toHaveCSS("background-color", "rgb(229, 231, 235)");
  await expect(slot).toHaveCSS("color", "rgb(75, 85, 99)");
  await expect(slot.locator(".slot-time")).toHaveCSS("text-decoration-line", "line-through");
  await expect(slot).toContainText(label);
});

Then("activating it with a click or the Enter key does not select it", async ({ page, world }) => {
  const slot = page.locator(`[data-start="${world.slotStart!.toISOString()}"]`);
  await slot.click({ force: true }); // aria-disabled: force the click to prove it is ignored
  await slot.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(slot).toHaveAttribute("aria-checked", "false");
  await expect(slot).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("button", { name: "Continue" }).first()).toBeDisabled();
});

Then("it is announced as {string}", async ({ page, world }, label: string) => {
  await expect(page.locator(`[data-start="${world.slotStart!.toISOString()}"]`)).toHaveAttribute("aria-label", label);
});

Then("neither the page nor the availability API response contains the booker's details", async ({ page, request }) => {
  const html = await page.content();
  expect(html).not.toContain("Secret Booker");
  expect(html).not.toContain("secret.booker");
  const d = formatLocalDate(nextTuesday());
  const res = await request.get(`/api/availability?from=${d}&to=${d}`);
  const text = await res.text();
  expect(text).not.toContain("Secret");
  expect(text).not.toContain("secret.booker");
  expect(Object.keys(JSON.parse(text).slots[0]).sort()).toEqual(["end", "start", "state"]);
});

// ── US-7.3 ──
Given("I selected an available slot and entered valid details", async ({ page, world }) => {
  const day = nextWeekday(WEEKDAYS.Thursday);
  world.slotStart = pacific(day, 14);
  await openBookOn(page, day);
  await selectSlotAndContinue(page, world.slotStart);
  await fillDetails(page);
});

When("I confirm the booking", async ({ page, world }) => {
  await confirmBooking(page, world);
});

Then("a booking is stored with status {string} for that slot", async ({ world }, status: string) => {
  expect(world.vars.status).toBe(201);
  const b = await db().booking.findFirst({ where: { slotStart: world.slotStart } });
  expect(b?.status).toBe(status);
  expect(b?.activeSlotKey).toBe(world.slotStart!.toISOString());
});

Then("I am on {string} showing the requested time in my time zone and that the firm will confirm it", async ({ page }, path: string) => {
  await expect(page).toHaveURL((u) => u.pathname === path);
  await expect(page.getByTestId("requested-time")).toContainText("2:00 PM");
  await expect(page.getByTestId("requested-note")).toContainText(/confirm/i);
  // No meeting link or invite until the firm confirms (FR-9).
  await expect(page.getByTestId("meeting-link")).toHaveCount(0);
});

Then("other visitors see that slot as {string}", async ({ request, world }, state: string) => {
  const d = formatLocalDate(nextWeekday(WEEKDAYS.Thursday));
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe(state.toLowerCase());
});

Given("I selected the Tuesday 10:00 Pacific slot", async ({ page, world }) => {
  world.slotStart = pacific(nextTuesday(), 10);
  await openBookOn(page, nextTuesday());
  await selectSlotAndContinue(page, world.slotStart);
  await fillDetails(page, { name: "Keep Me", email: "keep.me@example.com" });
});

Given("another visitor books that slot before I submit", async ({ request }) => {
  const res = await postBooking(request, "10.250.250.250", bookingBody(pacific(nextTuesday(), 10), "other@example.com"));
  expect(res.status()).toBe(201);
});

Then("the API responds {int} with code {string}", async ({ world }, status: number, code: string) => {
  expect(world.vars.status).toBe(status);
  expect((world.vars.json as { error?: { code: string } })?.error?.code).toBe(code);
});

Then("the slots are refreshed and my form inputs are preserved", async ({ page, world }) => {
  const taken = page.locator(`[data-start="${world.slotStart!.toISOString()}"]`);
  await expect(taken).toHaveAttribute("data-state", "booked");
  const other = pacific(nextTuesday(), 11);
  await selectSlotAndContinue(page, other);
  await expect(page.getByLabel("Name")).toHaveValue("Keep Me");
  await expect(page.getByLabel("Email")).toHaveValue("keep.me@example.com");
});

Given("the Tuesday 11:00 Pacific slot is available", async ({ request, world }) => {
  world.slotStart = pacific(nextTuesday(), 11);
  const d = formatLocalDate(nextTuesday());
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("available");
});

When("{int} booking requests for that slot are sent in parallel", async ({ request, world }, n: number) => {
  const reqs = Array.from({ length: n }, (_, i) => postBooking(request, `10.200.0.${i + 1}`, bookingBody(world.slotStart!, `racer${i}@example.com`)));
  world.vars.statuses = (await Promise.all(reqs)).map((r) => r.status());
});

Then("exactly {int} response is {int} and {int} responses are {int}", async ({ world }, a: number, sa: number, b: number, sb: number) => {
  const st = world.vars.statuses as number[];
  expect(st.filter((s) => s === sa)).toHaveLength(a);
  expect(st.filter((s) => s === sb)).toHaveLength(b);
});

Then("exactly {int} active booking exists for that slot", async ({ world }, n: number) => {
  expect(await db().booking.count({ where: { slotStart: world.slotStart, status: { in: ["PENDING", "CONFIRMED"] } } })).toBe(n);
});

Given("{string} has {int} future active bookings", async ({}, email: string, n: number) => {
  // One still awaiting confirmation, the rest confirmed: both hold a slot and count towards the limit.
  for (let i = 0; i < n; i++) await insertBooking(pacific(nextWeekday(WEEKDAYS.Wednesday), 9 + i), { email, status: i === 0 ? "PENDING" : "CONFIRMED" });
});

When("{string} tries to book another slot", async ({ request, world }, email: string) => {
  const res = await postBooking(request, world.ip, bookingBody(pacific(nextWeekday(WEEKDAYS.Thursday), 9), email));
  world.vars.status = res.status();
  world.vars.json = await res.json();
});

When("a booking is submitted for next Tuesday 10:30 Pacific", async ({ request, world }) => {
  const res = await postBooking(request, world.ip, bookingBody(pacific(nextTuesday(), 10, 30), "half@example.com"));
  world.vars.status = res.status();
  world.vars.json = await res.json();
});

Then("no booking is stored", async () => {
  expect(await db().booking.count()).toBe(0);
});

// ── FR-11 analytics ──
Given("I complete a booking for service {string}", async ({ page, world }, service: string) => {
  const day = nextWeekday(WEEKDAYS.Friday);
  world.slotStart = pacific(day, 9);
  await openBookOn(page, day, `/book?service=${service.toLowerCase().replace(/_/g, "-")}`);
  await selectSlotAndContinue(page, world.slotStart);
  await fillDetails(page, { name: "Analytics Person", email: "analytics.person@example.com" });
  await confirmBooking(page, world);
  expect(world.vars.status).toBe(201);
});

When("the request-received page loads", async ({ page }) => {
  await expect(page).toHaveURL(/\/book\/requested$/);
  await expect(page.getByTestId("requested-time")).toBeVisible();
});

Then("a {string} analytics event is recorded with service {string}", async ({ page, world }, name: string, service: string) => {
  const events = (await page.evaluate(() => window.__gapEvents ?? [])) as { name: string; props: Record<string, string> }[];
  const ev = events.find((e) => e.name === name);
  expect(ev?.props.service).toBe(service);
  world.vars.event = ev;
});

Then("the event contains no name, email or phone", async ({ world }) => {
  const s = JSON.stringify(world.vars.event);
  expect(s).not.toMatch(/Analytics Person|analytics\.person|@/);
  expect(Object.keys((world.vars.event as { props: object }).props)).toEqual(["service"]);
});

// ── FR-8 Notifications ──
/** Confirms a PENDING request the way the firm does from its alert email: POST to the decision endpoint with the review token. */
/** The owner confirms from their personal review link (so the booking is assigned to them). */
async function firmConfirms(request: APIRequestContext, bookingId: string) {
  const userId = await ownerId();
  const res = await request.post(`/api/bookings/${bookingId}/decision`, { data: { token: decisionTokenFor(bookingId, userId), userId, action: "confirm" } });
  expect(res.status()).toBe(200);
}

Given("I requested a consultation", async ({ request, world }) => {
  world.email = world.email ?? "client@example.com";
  world.slotStart = pacific(nextTuesday(), 13);
  const res = await postBooking(request, world.ip, bookingBody(world.slotStart, world.email, { clientTimezone: "America/New_York" }));
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.status).toBe("PENDING");
  world.bookingId = body.id;
  world.vars.manageUrl = body.manageUrl;
});

Then("I receive a request-received email with a manage-booking link and no calendar invite", async ({ world }) => {
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-requested");
  expect(mail.text).toContain(world.vars.manageUrl as string);
  expect(mail.attachments).toHaveLength(0);
});

When("the firm confirms my request", async ({ request, world }) => {
  await firmConfirms(request, world.bookingId!);
});

When("the confirmation email is sent", async ({ world }) => {
  world.vars.mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-confirmation");
});

Then("{string} receives a calendar invitation addressed to them for the confirmed slot", async ({ world }, email: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(email) && m.tag === "firm-booking-confirmed");
  const ics = mail.attachments.find((a) => a.filename.endsWith(".ics"))!;
  expect(ics.content).toContain("METHOD:REQUEST");
  expect(ics.content.replace(/\r\n[ \t]/g, "")).toMatch(new RegExp(`ATTENDEE[^\\r\\n]*mailto:${email}`, "i"));
  const expected = world.slotStart!.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  expect(ics.content).toContain(`DTSTART:${expected}`);
});

Then("I receive an email showing the time in my time zone, the meeting link and a manage-booking link", async ({ world }) => {
  const mail = world.vars.mail as CapturedEmail;
  const etTime = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(world.slotStart!);
  expect(mail.text).toContain(etTime);
  expect(mail.text).toMatch(/E[SD]T/);
  expect(mail.text).toContain("https://meet.example.com/gap-e2e");
  expect(mail.text).toContain(world.vars.manageUrl as string);
});

Then("it has an .ics attachment whose DTSTART equals the booked slot in UTC", async ({ world }) => {
  const mail = world.vars.mail as CapturedEmail;
  const ics = mail.attachments.find((a) => a.filename.endsWith(".ics"))!;
  const expected = world.slotStart!.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  expect(ics.content).toContain(`DTSTART:${expected}`);
});

Given("the email provider returns an error", async ({ world }) => {
  world.email = "broken.inbox@fail.test";
});

When("a booking is requested", async ({ request, world }) => {
  world.email = world.email ?? "notify.client@example.com";
  world.slotStart = pacific(nextWeekday(WEEKDAYS.Wednesday), 15);
  const res = await postBooking(request, world.ip, bookingBody(world.slotStart, world.email, { name: "Notify Client", company: "Acme Widgets" }));
  expect(res.status()).toBe(201);
  world.bookingId = (await res.json()).id;
});

When("a booking is requested and the firm confirms it", async ({ request, world }) => {
  world.email = world.email ?? "notify.client@example.com";
  world.slotStart = pacific(nextWeekday(WEEKDAYS.Wednesday), 15);
  const res = await postBooking(request, world.ip, bookingBody(world.slotStart, world.email, { name: "Notify Client", company: "Acme Widgets" }));
  expect(res.status()).toBe(201);
  world.bookingId = (await res.json()).id;
  // The "request received" email fails first; the confirmation is what the scenario asserts on.
  await expect.poll(async () => (await db().booking.findUnique({ where: { id: world.bookingId } }))?.emailStatus, { timeout: 10_000 }).toBe("FAILED");
  await firmConfirms(request, world.bookingId!);
});

Then("the booking remains {string}", async ({ world }, status: string) => {
  expect((await db().booking.findUnique({ where: { id: world.bookingId } }))?.status).toBe(status);
});

Then("its email status is {string} after one retry", async ({ world }, status: string) => {
  await expect.poll(async () => (await db().booking.findUnique({ where: { id: world.bookingId } }))?.emailStatus, { timeout: 10_000 }).toBe(status);
});

Given("BOOKING_NOTIFY_EMAILS is {string}", async ({}, email: string) => {
  expect(email).toBe("owner@example.com"); // configured in playwright.config.ts serverEnv
});

Given("a staff member {string} named {string} receives booking requests", async ({}, email: string, name: string) => {
  await upsertStaff(email, name, { title: "Accountant", notifyBookings: true });
});

Given("a staff member {string} named {string} has booking requests turned off", async ({}, email: string, name: string) => {
  await upsertStaff(email, name, { notifyBookings: false });
});

Then("{string} receives a request notification with their own confirm link", async ({ world }, email: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(email) && m.tag === "firm-booking-request");
  const theirs = await userIdByEmail(email);
  const owner = await ownerId();
  expect(mail.to).toEqual([email]); // one personal email per member, never a shared one
  expect(mail.text).toMatch(new RegExp(`/book/review/${world.bookingId}\\?u=${theirs}&t=[A-Za-z0-9_-]+&action=confirm`));
  expect(mail.text).not.toContain(`u=${owner}&`);
});

Then("{string} receives no request notification", async ({}, email: string) => {
  // The owner's copy has already arrived (asserted above), so the outbox is settled for this request.
  expect(outbox.to(email, "firm-booking-request")).toHaveLength(0);
});

Then("{string} receives a request notification with the client's details, service interest and confirm and decline links", async ({ world }, email: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(email) && m.tag === "firm-booking-request");
  expect(mail.text).toContain("Notify Client");
  expect(mail.text).toContain(world.email!);
  expect(mail.text).toContain("Acme Widgets");
  expect(mail.text).toContain("Payroll");
  const owner = await ownerId();
  expect(mail.text).toMatch(new RegExp(`/book/review/${world.bookingId}\\?u=${owner}&t=[A-Za-z0-9_-]+&action=confirm`));
  expect(mail.text).toMatch(new RegExp(`/book/review/${world.bookingId}\\?u=${owner}&t=[A-Za-z0-9_-]+&action=decline`));
  expect(mail.attachments).toHaveLength(0);
});

Given("a confirmed booking starts in {int} hours and no reminder was sent", async ({ world }, hours: number) => {
  const start = new Date(Date.now() + hours * 3_600_000); // inside the 23–25 h reminder band
  world.email = "remind.me@example.com";
  world.bookingId = (await insertBooking(start, { email: world.email })).id;
});

When("the reminder cron runs twice", async ({ request }) => {
  for (let i = 0; i < 2; i++) {
    const res = await request.get("/api/cron/reminders", { headers: { authorization: "Bearer e2e-cron-secret" } });
    expect(res.status()).toBe(200);
  }
});

Then("exactly {int} reminder email is sent", async ({ world }, n: number) => {
  expect(outbox.to(world.email!, "booking-reminder")).toHaveLength(n);
});

Then("the booking has a reminderSentAt timestamp", async ({ world }) => {
  expect((await db().booking.findUnique({ where: { id: world.bookingId } }))?.reminderSentAt).toBeInstanceOf(Date);
});

When("{string} is called without the cron secret", async ({ request, world }, path: string) => {
  const res = await request.get(path);
  world.vars.status = res.status();
});

Then("the API responds {int}", async ({ world }, status: number) => {
  expect(world.vars.status).toBe(status);
});

// ── FR-10 Manage booking ──
Given("the cancel cutoff is {int} hours", async ({}, h: number) => {
  expect((await db().bookingSettings.findUnique({ where: { id: 1 } }))?.cancelCutoffHours).toBe(h);
});

Given("I have a confirmed booking starting in {int} days", async ({ world }, days: number) => {
  const d = firstWeekdayAtLeast(days);
  world.email = "manage.me@example.com";
  world.slotStart = pacific(d, 10);
  world.date = d;
  const { id, token } = await insertBooking(world.slotStart, { email: world.email });
  world.bookingId = id;
  world.token = token;
});

/** First Mon–Fri date at least `days` days from today (firm TZ). */
function firstWeekdayAtLeast(days: number): LocalDate {
  let d = addDays(localDateOf(new Date(), FIRM_TZ), days);
  while ([0, 6].includes(new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay())) d = addDays(d, 1);
  return d;
}

Given("I have a confirmed booking starting in {int} hours", async ({ world }, hours: number) => {
  world.slotStart = new Date(Math.ceil((Date.now() + hours * 3_600_000) / 3_600_000) * 3_600_000);
  const { id, token } = await insertBooking(world.slotStart, { email: "soon@example.com" });
  world.bookingId = id;
  world.token = token;
});

When("I open my manage link", async ({ page, world }) => {
  await page.goto(`/book/manage/${world.token}`);
});

When("I open my manage link and confirm cancellation", async ({ page, world }) => {
  await page.goto(`/book/manage/${world.token}`);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByLabel("Reason").fill("Schedule change");
  await page.getByRole("button", { name: "Cancel consultation" }).click();
  await expect(page.getByTestId("manage-notice")).toContainText("cancelled");
});

Then("the booking is {string} and its slot is available on {string}", async ({ request, world }, status: string, _path: string) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe(status);
  expect(b?.activeSlotKey).toBeNull();
  const d = formatLocalDate(world.date!);
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("available");
});

Then("the firm and I receive cancellation emails", async ({ world }) => {
  await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-cancelled");
  await outbox.waitFor((m) => m.to.includes("owner@example.com") && m.tag === "firm-booking-cancelled");
});

Then("the Cancel and Reschedule buttons are not shown", async ({ page }) => {
  await expect(page.getByTestId("manage-card")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reschedule" })).toHaveCount(0);
});

Given("another slot is available", async ({ world }) => {
  world.vars.target = pacific(world.date!, 14);
});

async function startReschedule(page: Page, world: { token?: string; date?: LocalDate }) {
  await page.goto(`/book/manage/${world.token}`);
  await page.getByRole("button", { name: "Reschedule" }).click();
  await expect(page.getByTestId("month-calendar")).toBeVisible();
  await page.locator(`[data-date="${formatLocalDate(world.date!)}"]`).click();
}

When("I choose the new slot and confirm", async ({ page, world }) => {
  await startReschedule(page, world);
  await page.locator(`[data-start="${(world.vars.target as Date).toISOString()}"]`).click();
  const [res] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/reschedule")),
    page.getByRole("button", { name: "Confirm new time" }).click(),
  ]);
  world.vars.status = res.status();
});

Then("my booking moves to the new slot", async ({ world }) => {
  expect(world.vars.status).toBe(200);
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.slotStart.toISOString()).toBe((world.vars.target as Date).toISOString());
  expect(b?.activeSlotKey).toBe((world.vars.target as Date).toISOString());
});

Then("the old slot is available", async ({ request, world }) => {
  const d = formatLocalDate(world.date!);
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("available");
});

Then("I receive an updated invite", async ({ world }) => {
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-rescheduled");
  const ics = mail.attachments[0].content;
  expect(ics).toContain(`UID:${world.bookingId}@gapfinancial`);
  const expected = (world.vars.target as Date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  expect(ics).toContain(`DTSTART:${expected}`);
});

Given("the target slot gets booked by someone else as I confirm", async ({ world }) => {
  world.vars.target = pacific(world.date!, 15);
});

When("I confirm the reschedule", async ({ page, world }) => {
  await startReschedule(page, world);
  const target = world.vars.target as Date;
  await page.locator(`[data-start="${target.toISOString()}"]`).click();
  await insertBooking(target, { email: "sniper@example.com" }); // lands between selection and confirm
  const [res] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/reschedule")),
    page.getByRole("button", { name: "Confirm new time" }).click(),
  ]);
  world.vars.status = res.status();
  world.vars.json = await res.json();
});

Then("my original booking is unchanged", async ({ world }) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe("CONFIRMED");
  expect(b?.slotStart.toISOString()).toBe(world.slotStart!.toISOString());
  expect(b?.activeSlotKey).toBe(world.slotStart!.toISOString());
});


