import { expect, type Page } from "@playwright/test";
import { addDays, formatLocalDate } from "@/lib/booking/tz";
import { db, Given, nextWeekday, outbox, pacific, signInWithPassword, Then, When, WEEKDAYS } from "./fixtures";
import { setUserPassword } from "@/lib/passwords";
import { E2E } from "../../playwright.config";
import { agedFormToken, availability, insertBooking, ownerId, reviewPath, userIdByEmail } from "./helpers";
import { decisionTokenFor } from "@/lib/booking/tokens";

const ADMIN = "owner@example.com";

// ── FR-6 Contact ──
async function fillContact(page: Page, email = "lee@example.com") {
  await page.getByLabel("Name").fill("Lee Prospect");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("What can we help with?").selectOption("TAX_PLANNING_PREPARATION");
  await page.getByLabel("Message").fill("We need help planning for an S-corp election next year.");
  await page.getByRole("checkbox", { name: /I agree to be contacted/ }).check();
}

async function submitContact(page: Page, world: { vars: Record<string, unknown> }) {
  const resPromise = page.waitForResponse((r) => r.url().endsWith("/api/inquiries"), { timeout: 5000 }).catch(() => null);
  await page.getByRole("button", { name: "Send message" }).click();
  const res = await resPromise;
  world.vars.status = res?.status();
}

When("I submit the form with valid details and a passing spam check", async ({ page, world }) => {
  await fillContact(page);
  await submitContact(page, world);
});

Then("an inquiry is stored with status {string}", async ({}, status: string) => {
  const rows = await db().inquiry.findMany();
  expect(rows).toHaveLength(1);
  expect(rows[0].status).toBe(status);
});

Then("the firm receives a notification email with my details", async () => {
  const mail = await outbox.waitFor((m) => m.to.includes(ADMIN) && m.tag === "firm-inquiry-notice");
  expect(mail.text).toContain("Lee Prospect");
  expect(mail.text).toContain("lee@example.com");
  expect(mail.text).toContain("S-corp election");
});

When("I submit the form with email {string}", async ({ page, world }, email: string) => {
  await fillContact(page, email);
  await submitContact(page, world);
});

Then("I see an inline error on the email field", async ({ page }) => {
  const email = page.getByLabel("Email");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#c-email-error")).toBeVisible();
  await expect(email).toBeFocused();
});

Then("no inquiry is stored", async () => {
  expect(await db().inquiry.count()).toBe(0);
});

Given("my IP has submitted {int} inquiries in the last minute", async ({ request, world }, n: number) => {
  for (let i = 0; i < n; i++) {
    const res = await request.post("/api/inquiries", {
      headers: { "x-forwarded-for": world.ip },
      data: { name: "Burst", email: `burst${i}@example.com`, serviceInterest: "OTHER", message: "x".repeat(25), consent: true, formToken: agedFormToken("inquiry") },
    });
    expect(res.status()).toBe(201);
  }
});

When("I submit another inquiry", async ({ page, world }) => {
  await page.goto("/contact");
  await fillContact(page);
  await submitContact(page, world);
});

Then("the form shows {string}", async ({ page }, text: string) => {
  await expect(page.getByRole("alert").filter({ hasText: text })).toBeVisible();
});

Given("the honeypot field is filled", async ({ world }) => {
  world.vars.honeypot = "https://spam.example";
});

Given("the spam-check token is forged", async ({ world }) => {
  world.vars.formToken = "inquiry.0.forged-signature";
});

When("the inquiry is submitted", async ({ request, world }) => {
  const res = await request.post("/api/inquiries", {
    headers: { "x-forwarded-for": world.ip },
    data: {
      name: "Bot",
      email: "bot@example.com",
      serviceInterest: "OTHER",
      message: "Buy cheap things now please click",
      consent: true,
      formToken: (world.vars.formToken as string | undefined) ?? agedFormToken("inquiry"),
      website: world.vars.honeypot,
    },
  });
  world.vars.status = res.status();
});

Then("no inquiry is stored and no email is sent", async () => {
  await new Promise((r) => setTimeout(r, 750));
  expect(await db().inquiry.count()).toBe(0);
  expect(outbox.all()).toHaveLength(0);
});

// ── FR-9 Admin ──
async function signIn(page: Page, email = ADMIN) {
  await signInWithPassword(page, email);
}

async function ensureSignedIn(page: Page) {
  await page.goto("/admin/bookings");
  if (new URL(page.url()).pathname !== "/admin/bookings") await signIn(page);
}

Given("{string} is a seeded admin", async ({}, email: string) => {
  expect(await db().user.findUnique({ where: { email } })).toBeTruthy();
});

When("they sign in with their email and password", async ({ page }) => {
  await signIn(page);
});

Then("I am signed in and see the admin overview", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Good to see you");
  await expect(page.getByText(`Signed in as`)).toContainText(ADMIN);
});

When("I sign in as {string} with password {string}", async ({ page }, email: string, password: string) => {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
});

Then("I see {string} and stay on the sign-in page", async ({ page, context }, text: string) => {
  await expect(page.getByTestId("sign-in-error")).toHaveText(text);
  expect(new URL(page.url()).pathname).toBe("/admin/sign-in");
  const res = await context.request.get("/api/admin/bookings");
  expect(res.status()).toBe(401);
});

When("I request a password reset for {string}", async ({ page }, email: string) => {
  await page.goto("/admin/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a reset link" }).click();
  await expect(page.getByTestId("reset-status")).toBeVisible();
});

When("I open the emailed link and choose {string}", async ({ page }, password: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(ADMIN) && m.tag === "admin-password-reset");
  const url = mail.text.match(/https?:\/\/\S+reset-password\/\S+/)?.[0];
  expect(url).toBeTruthy();
  await page.goto(url!.replace(/[)\]]+$/, ""));
  await expect(page).toHaveURL(/\/admin\/reset-password\?token=/);
  await page.getByRole("textbox", { name: "New password", exact: true }).fill(password);
  await page.getByLabel("Confirm new password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/admin\/sign-in\?reset=1/);
});

Then("I can sign in with {string} but not with the old password", async ({ page }, password: string) => {
  await page.getByLabel("Email").fill(ADMIN);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(E2E.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("sign-in-error")).toBeVisible();
  await signInWithPassword(page, ADMIN, password);
});

Then("no email is sent", async () => {
  await new Promise((r) => setTimeout(r, 1000));
  expect(outbox.all()).toHaveLength(0);
});

Given("{string} is a deactivated staff member with password {string}", async ({}, email: string, password: string) => {
  const u = await db().user.create({ data: { email, name: "Former Staff", role: "STAFF", active: false, emailVerified: true } });
  await setUserPassword(db(), u.id, password);
});

Given("I am not signed in", async ({ context }) => {
  await context.clearCookies();
});

Then("I am redirected to {string}", async ({ page }, path: string) => {
  await expect(page).toHaveURL((u) => u.pathname === path);
});

Then("{string} responds {int}", async ({ request }, call: string, status: number) => {
  const [method, path] = call.split(" ");
  const res = await request.fetch(path, { method });
  expect(res.status()).toBe(status);
  expect((await res.json()).error.code).toBe("UNAUTHORIZED");
});

Given("I am signed in as an admin and upcoming bookings exist", async ({ page, world }) => {
  const later = pacific(nextWeekday(WEEKDAYS.Thursday), 15);
  const sooner = pacific(nextWeekday(WEEKDAYS.Tuesday), 9);
  await insertBooking(later, { name: "Zed Later", email: "zed@example.com", serviceInterest: "TAX_PLANNING_PREPARATION" });
  await insertBooking(sooner, { name: "Amy Sooner", email: "amy@example.com" });
  world.vars.order = [sooner, later].sort((a, b) => a.getTime() - b.getTime());
  await signIn(page);
});

Then("bookings are sorted by start time in Pacific time with name, email, service and status", async ({ page }) => {
  await page.goto("/admin/bookings");
  const table = page.getByTestId("bookings-table");
  await expect(table.getByRole("columnheader", { name: /Date \/ time \(PT\)/ })).toBeVisible();
  const rows = table.locator("tbody tr");
  await expect(rows).toHaveCount(2);
  const first = rows.nth(0);
  // Insert order differs from start order; the sooner booking must be first.
  const names = await rows.locator("td:nth-child(2)").allTextContents();
  const sooner = await db().booking.findFirst({ orderBy: { slotStart: "asc" } });
  expect(names[0]).toBe(sooner!.name);
  await expect(first).toContainText(sooner!.email);
  await expect(first).toContainText(/Payroll|Tax Planning/);
  await expect(first).toContainText("Confirmed");
  await expect(first.locator("td").first()).toContainText(/P[SD]T/);
});

Given("I am signed in as an admin and an upcoming confirmed booking exists", async ({ page, world }) => {
  world.date = nextWeekday(WEEKDAYS.Wednesday);
  world.slotStart = pacific(world.date, 11);
  world.email = "cancel.me@example.com";
  world.bookingId = (await insertBooking(world.slotStart, { email: world.email, name: "Casey Cancel" })).id;
  await signIn(page);
});

When("I cancel it with reason {string}", async ({ page }, reason: string) => {
  await page.goto("/admin/bookings");
  await page.getByRole("button", { name: "Actions for Casey Cancel" }).click();
  await page.getByRole("menuitem", { name: "Cancel…" }).click();
  await page.getByLabel(/Reason/).fill(reason);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Booking for Casey Cancel cancelled.").first()).toBeVisible();
});

Then("its status is {string} and its slot is available on {string}", async ({ request, world }, status: string, _path: string) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe(status);
  expect(b?.cancelReason).toBe("Conflict");
  const d = formatLocalDate(world.date!);
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("available");
});

Then("the client receives a cancellation email with a rebook link", async ({ world }) => {
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-cancelled");
  expect(mail.text).toMatch(/Book a new time\s+https?:\/\/\S+\/book\?service=payroll/);
});

Given("I am signed in as an admin and a past confirmed booking exists", async ({ page, world }) => {
  const yesterday = new Date(Date.now() - 26 * 3_600_000);
  yesterday.setUTCMinutes(0, 0, 0);
  world.bookingId = (await insertBooking(yesterday, { name: "Pat Past", email: "past@example.com" })).id;
  await signIn(page);
});

When("I mark it {string}", async ({ page }, label: string) => {
  await page.goto("/admin/bookings?scope=past");
  await page.getByRole("button", { name: "Actions for Pat Past" }).click();
  await page.getByRole("menuitem", { name: label === "No-show" ? "Mark no-show" : "Mark completed" }).click();
  await expect(page.getByText(`Booking for Pat Past marked ${label.toLowerCase()}.`).first()).toBeVisible();
});

Then("its status is {string} and it is not listed under Upcoming", async ({ page, world }, status: string) => {
  expect((await db().booking.findUnique({ where: { id: world.bookingId } }))?.status).toBe(status);
  await page.goto("/admin/bookings?scope=upcoming");
  await expect(page.getByTestId("bookings-table")).not.toContainText("Pat Past");
});

Given("I am signed in as an admin", async ({ page }) => {
  await signIn(page);
});

When("I set Friday availability to 09:00-12:00 only and save", async ({ page, world }) => {
  await ensureSignedIn(page);
  await page.goto("/admin/availability");
  const friday = page.locator('[data-weekday="5"]');
  await friday.getByRole("button", { name: /Remove Friday window 13:00–17:00/ }).click();
  const [res] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/admin/availability") && r.request().method() === "PUT"), page.getByTestId("save-availability").click()]);
  world.vars.status = res.status();
  world.vars.json = await res.json();
});

Then("visitors see only 9, 10 and 11 AM Pacific slots on Fridays", async ({ request }) => {
  const fri = nextWeekday(WEEKDAYS.Friday);
  const d = formatLocalDate(fri);
  const { slots } = await availability(request, d, d);
  expect(slots.map((s) => s.start)).toEqual([9, 10, 11].map((h) => pacific(fri, h).toISOString()));
});

When("I add a blackout from Apr 13 00:00 to Apr 15 23:59 Pacific", async ({ page, world }) => {
  // The spec's example dates fall outside the 30-day horizon from "today"; use the same shape
  // (three consecutive days, all day, Pacific) within the horizon: next Tue–Thu.
  const start = nextWeekday(WEEKDAYS.Tuesday, 3);
  world.vars.blackoutDays = [start, addDays(start, 1), addDays(start, 2)];
  await page.goto("/admin/availability");
  await page.getByRole("button", { name: "Add blackout" }).click();
  await page.getByLabel("Start date").fill(formatLocalDate(start));
  await page.getByLabel("End date").fill(formatLocalDate(addDays(start, 2)));
  await page.getByLabel("Label").fill("Vacation");
  await page.getByRole("button", { name: "Save blackout" }).click();
  await expect(page.getByTestId("blackout-list")).toContainText("Vacation");
});

Then("no slots are offered on Apr 13, 14 and 15", async ({ request, world }) => {
  const days = world.vars.blackoutDays as ReturnType<typeof nextWeekday>[];
  const { slots } = await availability(request, formatLocalDate(addDays(days[0], -1)), formatLocalDate(addDays(days[2], 1)));
  const keys = days.map(formatLocalDate);
  const onDays = slots.filter((s) => keys.includes(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(s.start))));
  expect(onDays).toHaveLength(0);
  expect(slots.length).toBeGreaterThan(0); // the neighbouring days still have slots
});

Given("a confirmed booking exists next Friday at 14:00 Pacific", async ({ world }) => {
  world.slotStart = pacific(nextWeekday(WEEKDAYS.Friday), 14);
  world.bookingId = (await insertBooking(world.slotStart, { name: "Frankie Friday", email: "frankie@example.com" })).id;
});

Then("the save succeeds and the booking is still {string}", async ({ world }, status: string) => {
  expect(world.vars.status).toBe(200);
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe(status);
  expect(b?.activeSlotKey).toBe(world.slotStart!.toISOString());
});

Then("I see a warning listing that booking", async ({ page }) => {
  await expect(page.getByTestId("affected-bookings")).toContainText("Frankie Friday");
  await expect(page.getByRole("dialog")).toContainText("NOT been cancelled");
});

When("I save a window with end 09:00 before start 12:00", async ({ page, world }) => {
  await page.goto("/admin/availability");
  world.vars.before = await db().availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] });
  const monday = page.locator('[data-weekday="1"]');
  await monday.getByLabel("Monday window start").first().selectOption("720");
  await monday.getByLabel("Monday window end").first().selectOption("540");
  await page.getByTestId("save-availability").click();
});

Then("I see a validation error and nothing is saved", async ({ page, world }) => {
  await expect(page.getByRole("alert").filter({ hasText: "End time must be after start time" })).toBeVisible();
  await expect(page.getByTestId("availability-status")).toContainText("Nothing was saved");
  const after = await db().availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] });
  const strip = (rs: { weekday: number; startMinute: number; endMinute: number }[]) => rs.map(({ weekday, startMinute, endMinute }) => [weekday, startMinute, endMinute]);
  expect(strip(after)).toEqual(strip(world.vars.before as never));
});

Given("I am signed in as an admin and NEW inquiries exist", async ({ page }) => {
  await db().inquiry.create({ data: { name: "Older Lead", email: "older@example.com", serviceInterest: "PAYROLL", message: "Older inquiry text here.", createdAt: new Date(Date.now() - 3_600_000) } });
  await db().inquiry.create({ data: { name: "Newer Lead", email: "newer@example.com", serviceInterest: "FRACTIONAL_CFO", message: "Newer inquiry text here." } });
  await signIn(page);
});

Then("I see them newest first with a {string} badge", async ({ page }, badge: string) => {
  const items = page.getByTestId("inquiries-list").locator("li");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("Newer Lead");
  await expect(items.nth(1)).toContainText("Older Lead");
  await expect(items.nth(0).getByText(badge, { exact: true })).toBeVisible();
});

Then("I can mark one {string}", async ({ page }, label: string) => {
  const first = page.getByTestId("inquiries-list").locator("li").first();
  await first.getByRole("button", { name: `Mark ${label.toLowerCase()}` }).click();
  await expect(first.getByText(label, { exact: true })).toBeVisible();
  expect((await db().inquiry.findFirst({ where: { name: "Newer Lead" } }))?.status).toBe("RESPONDED");
});

Then("the admin bookings list shows a warning for it", async ({ page, world }) => {
  await signIn(page);
  await page.goto("/admin/bookings");
  await expect(page.locator(`tr[data-booking-id="${world.bookingId}"]`).getByTestId("email-failed")).toBeVisible();
});

// ── US-9.2 confirm / decline requests ──
Given("I am signed in as an admin and a pending consultation request exists", async ({ page, world }) => {
  world.date = nextWeekday(WEEKDAYS.Thursday);
  world.slotStart = pacific(world.date, 10);
  world.email = "ask.me@example.com";
  world.bookingId = (await insertBooking(world.slotStart, { email: world.email, name: "Riley Request", status: "PENDING" })).id;
  await signIn(page);
});

Then("the request is listed under Requests with status {string}", async ({ page }, label: string) => {
  await page.goto("/admin/bookings?scope=requests");
  const row = page.getByTestId("bookings-table").locator("tbody tr").first();
  await expect(row).toContainText("Riley Request");
  await expect(row).toContainText(label);
  await expect(page.getByTestId("requests-count")).toHaveText("1");
});

When("I confirm the request", async ({ page }) => {
  await page.goto("/admin/bookings?scope=requests");
  await page.getByRole("button", { name: "Actions for Riley Request" }).click();
  await page.getByRole("menuitem", { name: "Confirm…" }).click();
  // The signed-in member is preselected as the one taking the consultation.
  await expect(page.getByLabel("Who takes this consultation?")).toContainText("(you)");
  await page.getByRole("button", { name: "Confirm request" }).click();
  await expect(page.getByText(/Booking for Riley Request confirmed and assigned to/).first()).toBeVisible();
});

Then("its status is {string} and the slot stays booked on {string}", async ({ request, world }, status: string, _path: string) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe(status);
  expect(b?.activeSlotKey).toBe(world.slotStart!.toISOString());
  expect(b?.confirmedAt).not.toBeNull();
  expect(b?.assignedToId).toBe(await ownerId()); // confirmed by the owner, so it is theirs
  const d = formatLocalDate(world.date!);
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("booked");
});

Then("the client receives a confirmation email with a calendar invite", async ({ world }) => {
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-confirmation");
  expect(mail.attachments.some((a) => a.filename.endsWith(".ics"))).toBe(true);
});

Then("the firm receives a calendar invitation for the slot", async () => {
  const mail = await outbox.waitFor((m) => m.to.includes(ADMIN) && m.tag === "firm-booking-confirmed");
  const ics = mail.attachments.find((a) => a.filename.endsWith(".ics"))!;
  expect(ics.content).toContain("METHOD:REQUEST");
  // The ics library folds long lines at 75 chars; unfold before matching the attendee.
  expect(ics.content.replace(/\r\n[ \t]/g, "")).toMatch(new RegExp(`ATTENDEE[^\\r\\n]*mailto:${ADMIN}`, "i"));
});

When("I decline the request with reason {string}", async ({ page }, reason: string) => {
  await page.goto("/admin/bookings?scope=requests");
  await page.getByRole("button", { name: "Actions for Riley Request" }).click();
  await page.getByRole("menuitem", { name: "Decline…" }).click();
  await page.getByLabel(/Reason/).fill(reason);
  await page.getByRole("button", { name: "Decline request" }).click();
  await expect(page.getByText("Booking for Riley Request declined.").first()).toBeVisible();
});

Then("its status is {string}, the slot is available on {string} and the client is asked to pick another time", async ({ request, world }, status: string, _path: string) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe(status);
  expect(b?.activeSlotKey).toBeNull();
  expect(b?.declineReason).toBe("Out of office");
  const d = formatLocalDate(world.date!);
  const { slots } = await availability(request, d, d);
  expect(slots.find((s) => s.start === world.slotStart!.toISOString())?.state).toBe("available");
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-declined");
  expect(mail.text).toMatch(/Pick another time\s+https?:\/\/\S+\/book\?service=payroll/);
});

// ── US-9.2 one-click review link from the alert email ──
Given("a pending consultation request exists", async ({ world }) => {
  world.date = nextWeekday(WEEKDAYS.Thursday);
  world.slotStart = pacific(world.date, 10);
  world.email = "ask.me@example.com";
  world.bookingId = (await insertBooking(world.slotStart, { email: world.email, name: "Riley Request", status: "PENDING" })).id;
});

When("I open the review link from the alert email and confirm", async ({ page, world }) => {
  await page.goto(reviewPath(world.bookingId!, await ownerId(), "confirm"));
  await expect(page.getByTestId("review-request")).toContainText("Riley Request");
  await page.getByRole("button", { name: "Confirm and take it" }).click();
  await expect(page.getByTestId("review-result")).toContainText("Confirmed");
});

When("I open the review link with a wrong token", async ({ page, world }) => {
  const owner = await ownerId();
  const res = await page.goto(`/book/review/${world.bookingId}?u=${owner}&t=${"x".repeat(43)}`);
  world.vars.status = res?.status();
  // A valid token for another member's id is just as useless.
  const swapped = await page.goto(`/book/review/${world.bookingId}?u=someone-else&t=${decisionTokenFor(world.bookingId!, owner)}`);
  expect(swapped?.status()).toBe(404);
});

Then("the review page responds 404 and the request is still {string}", async ({ world }, status: string) => {
  expect(world.vars.status).toBe(404);
  expect((await db().booking.findUnique({ where: { id: world.bookingId } }))?.status).toBe(status);
});

When("the confirm link is opened a second time", async ({ request, world }) => {
  const userId = await ownerId();
  const res = await request.post(`/api/bookings/${world.bookingId}/decision`, { data: { token: decisionTokenFor(world.bookingId!, userId), userId, action: "decline" } });
  world.vars.status = res.status();
  world.vars.json = await res.json();
});

// ── US-9.2 whoever confirms first takes the consultation ──
When("{string} confirms from their review link", async ({ page, world }, email: string) => {
  const userId = await userIdByEmail(email);
  await page.goto(reviewPath(world.bookingId!, userId, "confirm"));
  await expect(page.getByTestId("reviewer")).toContainText("Haresh Patel");
  await page.getByRole("button", { name: "Confirm and take it" }).click();
  await expect(page.getByTestId("review-result")).toContainText("Confirmed");
});

Then("the booking is assigned to {string} and the slot stays booked", async ({ world }, email: string) => {
  const b = await db().booking.findUnique({ where: { id: world.bookingId } });
  expect(b?.status).toBe("CONFIRMED");
  expect(b?.assignedToId).toBe(await userIdByEmail(email));
  expect(b?.activeSlotKey).toBe(world.slotStart!.toISOString());
});

Then("{string} receives the calendar invitation and {string} is told {string} took it", async ({}, assignee: string, other: string, name: string) => {
  const invite = await outbox.waitFor((m) => m.to.includes(assignee) && m.tag === "firm-booking-confirmed");
  expect(invite.to).toEqual([assignee]);
  const ics = invite.attachments.find((a) => a.filename.endsWith(".ics"))!;
  expect(ics.content).toContain("METHOD:REQUEST");
  expect(ics.content.replace(/\r\n[ \t]/g, "")).toMatch(new RegExp(`ATTENDEE[^\\r\\n]*mailto:${assignee}`, "i"));
  expect(ics.content.replace(/\r\n[ \t]/g, "")).not.toMatch(new RegExp(`mailto:${other}`, "i"));
  const notice = await outbox.waitFor((m) => m.to.includes(other) && m.tag === "firm-booking-claimed");
  expect(notice.text).toContain(`${name} is taking this consultation`);
  expect(notice.attachments).toHaveLength(0);
  expect(outbox.to(other, "firm-booking-confirmed")).toHaveLength(0);
});

Then("the client is told they'll meet {string}", async ({ world }, who: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(world.email!) && m.tag === "booking-confirmation");
  expect(mail.text).toContain(`You'll meet with ${who}`);
});

When("{string} tries to confirm the same request from their review link", async ({ request, world }, email: string) => {
  const userId = await userIdByEmail(email);
  const res = await request.post(`/api/bookings/${world.bookingId}/decision`, { data: { token: decisionTokenFor(world.bookingId!, userId), userId, action: "confirm" } });
  world.vars.status = res.status();
  world.vars.json = await res.json();
  expect((world.vars.json as { error: { message: string } }).error.message).toContain("by Haresh Patel");
});

Then("the API responds 422 with code {string} and the booking is still {string}", async ({ world }, code: string, status: string) => {
  expect(world.vars.status).toBe(422);
  expect((world.vars.json as { error: { code: string } }).error.code).toBe(code);
  expect((await db().booking.findUnique({ where: { id: world.bookingId } }))?.status).toBe(status);
});
