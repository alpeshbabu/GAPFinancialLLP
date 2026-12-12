import { expect, type Page } from "@playwright/test";
import { db, Given, outbox, signInWithPassword, Then, When } from "./fixtures";
import { setUserPassword } from "@/lib/passwords";
import { E2E } from "../../playwright.config";

const OWNER = "owner@example.com";

const STAFF_PASSWORD = "staff-password-12345";

async function signInAs(page: Page, email: string) {
  await signInWithPassword(page, email, email === OWNER ? E2E.password : STAFF_PASSWORD);
}

async function createClient(email: string, name: string, assignedToId: string | null = null) {
  return db().client.create({ data: { email, name, assignedToId } });
}

async function createStaff(email: string) {
  const u = await db().user.upsert({ where: { email }, update: {}, create: { email, name: "Sam Staff", role: "STAFF", emailVerified: true } });
  await setUserPassword(db(), u.id, STAFF_PASSWORD);
  return u;
}

async function logActivity(page: Page, type: string, body: string) {
  await page.getByLabel("Activity type").selectOption({ label: type });
  await page.getByLabel("Details").fill(body);
  await page.getByRole("button", { name: "Add to timeline" }).click();
}

// ── Inquiry → client ──
Given("I am signed in as the owner and an inquiry from {string} exists", async ({ page, world }, email: string) => {
  const i = await db().inquiry.create({
    data: { name: "Lee Prospect", email, serviceInterest: "TAX_PLANNING_PREPARATION", message: "Planning an S-corp election next year." },
  });
  world.vars.inquiryId = i.id;
  await signInAs(page, OWNER);
});

When("I choose {string} on that inquiry", async ({ page, world }, label: string) => {
  await page.goto("/admin/inquiries");
  await page.locator(`[data-inquiry-id="${world.vars.inquiryId}"]`).getByRole("button", { name: label }).click();
});

Then("a client record for {string} opens with the inquiry in its timeline", async ({ page }, email: string) => {
  await expect(page).toHaveURL(/\/admin\/clients\/\w+/);
  await expect(page.getByRole("heading", { level: 1, name: "Lee Prospect" })).toBeVisible();
  await expect(page.getByTestId("client-timeline")).toContainText("Sent a website inquiry");
  const c = await db().client.findUnique({ where: { email } });
  expect(c?.services).toEqual(["TAX_PLANNING_PREPARATION"]);
});

When("I log a {string} saying {string}", async ({ page, world }, type: string, body: string) => {
  if (world.vars.clientId) await page.goto(`/admin/clients/${world.vars.clientId}`);
  world.vars.note = body;
  await logActivity(page, type, body);
});

Then("the call appears at the top of the timeline and in Communications", async ({ page, world }) => {
  const first = page.getByTestId("client-timeline").locator("li").first();
  await expect(first).toContainText(world.vars.note as string);
  await expect(first).toContainText("Call");
  await page.goto("/admin/communications");
  await expect(page.getByTestId("activity-feed")).toContainText(world.vars.note as string);
});

// ── Sensitive data ──
Given("I am signed in as the owner and a client {string} exists", async ({ page, world }, email: string) => {
  world.vars.clientId = (await createClient(email, "Dana Ortiz")).id;
  await signInAs(page, OWNER);
});

Then("I see {string} and nothing is logged", async ({ page }, text: string) => {
  await expect(page.getByRole("alert").filter({ hasText: text })).toBeVisible();
  expect(await db().clientActivity.count()).toBe(0);
});

// ── Staff scope ──
Given(
  "a staff member {string} is assigned client {string} and not {string}",
  async ({ world }, staffEmail: string, mine: string, other: string) => {
    const s = await createStaff(staffEmail);
    await createClient(mine, "Dana Ortiz", s.id);
    world.vars.otherId = (await createClient(other, "Omar Haddad")).id;
  },
);

When("{string} signs in", async ({ page }, email: string) => {
  await signInAs(page, email);
});

Then("the clients list shows {string} but not {string}", async ({ page }, mine: string, other: string) => {
  await page.goto("/admin/clients");
  await expect(page.getByTestId("clients-table")).toContainText(mine);
  await expect(page.getByTestId("clients-table")).not.toContainText(other);
});

Then("opening the client {string} shows not found", async ({ page, world }, _email: string) => {
  const res = await page.goto(`/admin/clients/${world.vars.otherId}`);
  expect(res?.status()).toBe(404);
});

Then("the navigation has no {string} or {string} links", async ({ page }, a: string, b: string) => {
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Admin" });
  await expect(nav.getByRole("link", { name: "Clients" })).toBeVisible();
  await expect(nav.getByRole("link", { name: a })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: b })).toHaveCount(0);
});

Then("{string} as staff responds {int}", async ({ page }, call: string, status: number) => {
  const [method, path] = call.split(" ");
  const res = await page.request.fetch(path, { method, data: { phone: "(000) 000-0000" } });
  expect(res.status()).toBe(status);
});

// ── Team ──
Given("I am signed in as the owner", async ({ page }) => {
  await signInAs(page, OWNER);
});

When("I add team member {string} with email {string} as {string}", async ({ page }, name: string, email: string, role: string) => {
  await page.goto("/admin/team");
  await page.getByRole("button", { name: "Add team member" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Work email").fill(email);
  await dialog.getByLabel("Role").selectOption({ label: role });
  await dialog.getByRole("button", { name: "Add and send password link" }).click();
  await expect(dialog).toBeHidden();
});

Then("{string} appears in the team list as Staff", async ({ page }, email: string) => {
  const row = page.locator(`[data-member="${email}"]`);
  await expect(row).toBeVisible();
  await expect(row.getByRole("combobox")).toHaveValue("STAFF");
});

Then("{string} receives an email with a link to set their password", async ({ page }, email: string) => {
  const mail = await outbox.waitFor((m) => m.to.includes(email) && m.tag === "admin-password-setup");
  expect(mail.text).toMatch(/reset-password\//);
  await expect(page.locator(`[data-member="${email}"]`)).toContainText("Not set yet");
});

Then("I can't deactivate or demote myself on the team page", async ({ page }) => {
  await page.goto("/admin/team");
  const me = page.locator(`[data-member="${OWNER}"]`);
  await expect(me.getByRole("combobox")).toBeDisabled();
  await expect(me.getByRole("button", { name: "Deactivate" })).toHaveCount(0);
  const self = await db().user.findUniqueOrThrow({ where: { email: OWNER } });
  const res = await page.request.patch(`/api/admin/team/${self.id}`, { data: { active: false } });
  expect(res.status()).toBe(409);
});

// ── Site settings ──
When(
  "I set the phone to {string}, the client portal URL to {string} and turn on the announcement {string}",
  async ({ page }, phone: string, portal: string, announcement: string) => {
    await page.goto("/admin/settings");
    await page.getByLabel("Phone").fill(phone);
    await page.getByLabel("Client login URL").fill(portal);
    await page.getByLabel("Message").fill(announcement);
    await page.getByLabel("Show the banner on the site").check();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByRole("status")).toContainText("Saved");
  },
);

Then("the public footer shows {string}", async ({ page }, phone: string) => {
  await page.goto("/");
  await expect(page.locator("footer")).toContainText(phone);
});

Then("the header shows a {string} link to {string}", async ({ page }, label: string, href: string) => {
  await expect(page.getByTestId("client-login")).toHaveText(label);
  await expect(page.getByTestId("client-login")).toHaveAttribute("href", href);
});

Then("every public page shows the announcement {string}", async ({ page }, text: string) => {
  for (const path of ["/", "/services", "/contact", "/book"]) {
    await page.goto(path);
    await expect(page.getByTestId("site-announcement")).toHaveText(text);
  }
});

// ── Insights ──
Given("a staff member {string} is signed in", async ({ page, world }, email: string) => {
  await createStaff(email);
  world.vars.staff = email;
  await signInAs(page, email);
});

When("they create a draft article {string}", async ({ page }, title: string) => {
  await page.goto("/admin/insights/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Summary").fill("Everything to reconcile before W-2s go out: wages, withholding, benefits and state filings, in one list.");
  await page.getByRole("checkbox", { name: "Payroll" }).check();
  await page.getByLabel("Article body (Markdown)").fill(
    "## Reconcile wages\n\nCompare year-to-date payroll registers to the general ledger and to the four quarterly 941 filings. " +
      "Differences usually come from manual checks, voids or fringe benefits that were never run through payroll.\n\n" +
      "## Check employee details\n\nConfirm names and mailing addresses before W-2s are printed.",
  );
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/\/admin\/insights\/\w+$/);
});

Then("they see no {string} button", async ({ page }, label: string) => {
  await expect(page.getByRole("button", { name: "Save draft" })).toBeVisible();
  await expect(page.getByRole("button", { name: label, exact: true })).toHaveCount(0);
});

When("the owner signs in and publishes it", async ({ page }) => {
  const id = (await db().insight.findFirstOrThrow()).id;
  await signInAs(page, OWNER);
  await page.goto(`/admin/insights/${id}`);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Published");
});

Then("{string} shows the article with the disclaimer", async ({ page }, path: string) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Year-end payroll checklist");
  await expect(page.getByRole("heading", { name: "Reconcile wages" })).toBeVisible();
  await expect(page.getByTestId("article-disclaimer")).toBeVisible();
});
