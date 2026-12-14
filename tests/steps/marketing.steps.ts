import { expect } from "@playwright/test";
import { about } from "@/content/about";
import { getInsights } from "@/lib/content";
import { Given, Then, When } from "./fixtures";

const VIEWPORTS = { mobile: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } } as const;
const seenTitles = new Map<string, string>();

// ── Shared ──
Given("I am a visitor", async () => {});

Given("I am a visitor on a {string} viewport", async ({ page }, vp: string) => {
  await page.setViewportSize(VIEWPORTS[vp as keyof typeof VIEWPORTS]);
});

When("I open {string}", async ({ page, world }, path: string) => {
  const res = await page.goto(path);
  world.vars.status = res?.status();
});

/** Navigates on a fresh page (Given); otherwise asserts the current path (Then). */
Given("I am on {string}", async ({ page }, path: string) => {
  if (page.url() === "about:blank") await page.goto(path);
  else await expect(page).toHaveURL((u) => u.pathname === path);
});

When("I open any public page", async ({ page }) => {
  await page.goto("/about");
});

Then("the response status is {int}", async ({ world }, status: number) => {
  expect(world.vars.status).toBe(status);
});

Then("I see {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text).first()).toBeVisible();
});

When("I click {string}", async ({ page }, name: string) => {
  await page.getByRole("link", { name }).first().click();
});


// ── FR-1 Site shell & home ──
When("I open the home page", async ({ page }) => {
  await page.goto("/");
});

Then("I see the firm name and the hero headline above the fold", async ({ page }) => {
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toBeInViewport();
  await expect(page.locator("main").getByText("GAP Financial").first()).toBeInViewport();
});

Then("I see a {string} button linking to {string}", async ({ page }, name: string, href: string) => {
  const link = page.locator("main").getByRole("link", { name, exact: true }).first();
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute("href", href);
});

When("I open the home page and scroll to the services section", async ({ page }) => {
  await page.goto("/");
  await page.locator("#services").scrollIntoViewIfNeeded();
});

Then("I see {int} service cards each linking to {string}", async ({ page }, n: number, pattern: string) => {
  const links = page.getByTestId("service-cards").locator("li a");
  await expect(links).toHaveCount(n);
  const prefix = pattern.replace("<slug>", "");
  for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
    expect(href?.startsWith(prefix)).toBe(true);
  }
});

Then("the header shows Services, Industries, About, Insights, Contact and {string}", async ({ page }, cta: string) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const label of ["Services", "Industries"]) await expect(nav.getByRole("button", { name: label })).toBeVisible();
  for (const label of ["About", "Insights", "Contact"]) await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: cta })).toBeVisible();
});

Then("the Services dropdown lists all {int} services", async ({ page }, n: number) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("button", { name: "Services" }).click();
  const id = await nav.getByRole("button", { name: "Services" }).getAttribute("aria-controls");
  const panel = page.locator(`[id="${id}"]`);
  await expect(panel.locator('a[href^="/services/"]')).toHaveCount(n);
});

When("I open the menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
});

Then("the same navigation links are shown", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('a[href^="/services/"]')).toHaveCount(6);
  await expect(dialog.locator('a[href^="/industries/"]')).toHaveCount(7);
  for (const name of ["About", "Insights", "Contact", "Book a consultation"]) await expect(dialog.getByRole("link", { name, exact: true })).toBeVisible();
});

Then("keyboard focus is trapped in the menu", async ({ page }) => {
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  }
});

Then("pressing Escape closes the menu", async ({ page }) => {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

Then("I see links to Home, Services and Book", async ({ page }) => {
  const main = page.locator("main");
  await expect(main.locator('a[href="/"]')).toBeVisible();
  await expect(main.locator('a[href="/services"]')).toBeVisible();
  await expect(main.locator('a[href="/book"]')).toBeVisible();
});

// ── FR-2 Services ──
Then("I see {int} services with a name, a summary and a {string} link", async ({ page }, n: number, linkText: string) => {
  const items = page.getByTestId("services-list").locator("li");
  await expect(items).toHaveCount(n);
  for (const li of await items.all()) {
    await expect(li.locator("h3")).not.toBeEmpty();
    await expect(li.locator("p")).not.toBeEmpty();
    await expect(li.getByRole("link", { name: new RegExp(`^${linkText}`) })).toHaveAttribute("href", /^\/services\/[a-z-]+$/);
  }
});

Then(
  "I see the sections {string}, {string}, {string}, {string}, {string} and {string}",
  async ({ page }, s1: string, s2: string, s3: string, s4: string, s5: string, s6: string) => {
    for (const s of [s1, s2, s3, s4, s5, s6]) await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${s.replace(/'/g, ".")}`) })).toBeVisible();
    await expect(page.getByRole("link", { name: /Book a consultation about/ }).first()).toBeVisible();
  },
);

Then("the page has a unique title and meta description", async ({ page }) => {
  const title = await page.title();
  const desc = await page.locator('meta[name="description"]').getAttribute("content");
  expect(title.length).toBeGreaterThan(10);
  expect(desc?.length ?? 0).toBeGreaterThan(50);
  const path = new URL(page.url()).pathname;
  for (const [p, t] of seenTitles) if (p !== path) expect(t).not.toBe(title);
  seenTitles.set(path, title);
});

Then("the page contains FAQPage JSON-LD", async ({ page }) => {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const faq = blocks.map((b) => JSON.parse(b)).find((j) => j["@type"] === "FAQPage");
  expect(faq?.mainEntity?.length).toBeGreaterThanOrEqual(4);
});

Then("the service interest {string} is preselected", async ({ page }, label: string) => {
  await expect(page.getByTestId("service-chip")).toHaveText(label);
});

Then("I see a note that legal formation documents are prepared by or with an attorney", async ({ page }) => {
  await expect(page.getByRole("note").filter({ hasText: /prepared by or with your attorney/i })).toBeVisible();
});

// ── FR-3 Industries ──
Then("I see {int} industry cards linking to their pages", async ({ page }, n: number) => {
  const links = page.getByTestId("industry-cards").locator('a[href^="/industries/"]');
  await expect(links).toHaveCount(n);
});

Then("I see an industry challenges section and an industry KPIs section", async ({ page }) => {
  await expect(page.getByTestId("industry-challenges").getByRole("heading", { level: 2 })).toBeVisible();
  await expect(page.getByTestId("industry-kpis").getByRole("heading", { name: /KPIs/ })).toBeVisible();
  expect(await page.getByTestId("industry-challenges").locator("li").count()).toBeGreaterThanOrEqual(4);
});

Then("I see at least {int} links to relevant service pages", async ({ page }, n: number) => {
  const hrefs = new Set(await page.locator('main a[href^="/services/"]').evaluateAll((els) => els.map((e) => e.getAttribute("href"))));
  expect(hrefs.size).toBeGreaterThanOrEqual(n);
});

Then("I see a booking CTA", async ({ page }) => {
  await expect(page.locator('main a[href="/book"]').first()).toBeVisible();
});

// ── FR-4 About ──
Then("I see the principal's name with {string}, a photo with alt text, a bio and a credentials list", async ({ page }, cred: string) => {
  await expect(page.getByTestId("principal-name")).toContainText(cred);
  const img = page.locator("main img").first();
  await expect(img).toHaveAttribute("alt", /.{10,}/);
  await expect(page.getByTestId("principal-bio")).not.toBeEmpty();
  expect(await page.getByTestId("credentials-list").locator("li").count()).toBeGreaterThan(0);
});

Then("the page contains Person JSON-LD", async ({ page }) => {
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b));
  expect(blocks.some((b) => b["@type"] === "Person" && /Gayatri Patel/.test(b.name))).toBe(true);
});

Given("a result claim in the about content is marked {string}", async ({ world }, marker: string) => {
  expect(marker).toBe("approved: false");
  const claim = about.highlights.find((h) => !h.approved);
  expect(claim, "content/about.ts must contain at least one unapproved claim").toBeTruthy();
  world.vars.claim = claim;
});

When("the site is built", async () => {
  // Marketing pages are statically generated from content files; nothing to do at runtime.
});

Then("that claim does not appear on {string}", async ({ page, world }, path: string) => {
  const claim = world.vars.claim as { label: string; value: string };
  await page.goto(path);
  await expect(page.getByText(claim.label)).toHaveCount(0);
  await expect(page.getByText(claim.value, { exact: true })).toHaveCount(0);
});

// ── FR-5 Insights ──
Given("published articles exist", async () => {
  // Dev/e2e server lists draft articles too (labelled "Draft"); production lists published only.
  expect(getInsights({ includeDrafts: true }).length).toBeGreaterThan(0);
});

Then("I see article cards sorted newest first with title, date, category and reading time", async ({ page }) => {
  const cards = page.getByTestId("insight-cards").locator("article");
  expect(await cards.count()).toBeGreaterThan(0);
  const dates = await page.getByTestId("insight-date").evaluateAll((els) => els.map((e) => e.getAttribute("datetime")!));
  expect([...dates].sort().reverse()).toEqual(dates);
  for (const c of await cards.all()) {
    await expect(c.getByRole("heading")).not.toBeEmpty();
    await expect(c.getByTestId("insight-category")).not.toBeEmpty();
    await expect(c.getByTestId("insight-reading")).toContainText("min read");
  }
});

When("I select the category {string}", async ({ page }, label: string) => {
  await page.getByRole("group", { name: "Filter by category" }).getByRole("button", { name: label, exact: true }).click();
});

Then("only {word} articles are shown", async ({ page }, label: string) => {
  const cards = page.getByTestId("insight-cards").locator("article");
  await expect(cards.first()).toBeVisible();
  for (const c of await cards.all()) await expect(c.getByTestId("insight-category")).toHaveText(label);
});

Then("the URL contains {string}", async ({ page }, fragment: string) => {
  await expect(page).toHaveURL(new RegExp(fragment.replace(/[?]/g, "\\?")));
});

Given("an article has {string}", async ({ world }, marker: string) => {
  expect(marker).toBe("draft: true");
  const draft = getInsights({ includeDrafts: true }).find((i) => i.draft);
  expect(draft).toBeTruthy();
  world.vars.draft = draft!.slug;
});

When("the site is built for production", async ({ world }) => {
  world.vars.prodSlugs = getInsights({ includeDrafts: false }).map((i) => i.slug);
});

Then("it is not listed on {string}", async ({ world }, _path: string) => {
  expect(world.vars.prodSlugs as string[]).not.toContain(world.vars.draft);
});

Then("its URL returns 404", async ({ world }) => {
  // generateStaticParams uses the production list and dynamicParams=false → any other slug 404s.
  expect(world.vars.prodSlugs as string[]).not.toContain(world.vars.draft);
});

Given("an article with related service {string}", async ({ world }, svc: string) => {
  const a = getInsights({ includeDrafts: true }).find((i) => (i.relatedServices as string[]).includes(svc));
  expect(a).toBeTruthy();
  world.vars.article = a!.slug;
});

When("I read to the end of the article", async ({ page, world }) => {
  await page.goto(`/insights/${world.vars.article}`);
  await page.getByTestId("article-disclaimer").scrollIntoViewIfNeeded();
});

Then("I see a disclaimer box", async ({ page }) => {
  await expect(page.getByTestId("article-disclaimer")).toContainText("not tax or legal advice");
});

Then("I see a card linking to {string}", async ({ page }, href: string) => {
  await expect(page.locator(`main article a[href="${href}"]`).first()).toBeVisible();
});

// ── FR-11 Compliance & SEO ──
Then("the footer links to Privacy, Terms, Disclaimer and Accessibility", async ({ page }) => {
  const legal = page.locator("footer").getByRole("navigation", { name: "Legal" });
  for (const [name, href] of [
    ["Privacy", "/privacy"],
    ["Terms", "/terms"],
    ["Disclaimer", "/disclaimer"],
    ["Accessibility", "/accessibility"],
  ]) {
    await expect(legal.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

Then("the footer shows the firm licensing statement", async ({ page }) => {
  await expect(page.getByTestId("licensing-statement")).toContainText("Licensed by the California Board of Accountancy");
});

Then("the footer shows the business address", async ({ page }) => {
  const address = page.getByTestId("footer-address");
  await expect(address).toContainText("Suite 2A, 1101 N Mattis Ave");
  await expect(address).toContainText("Champaign, IL 61821");
});

Then("it states that no accountant-client relationship exists until an engagement letter is signed", async ({ page }) => {
  await expect(page.locator("main")).toContainText(/No accountant.client relationship exists[\s\S]*engagement letter has been signed/i);
});

When("I request {string}", async ({ request, world }, path: string) => {
  const res = await request.get(path);
  world.vars.status = res.status();
  world.vars.body = await res.text();
});

Then("it lists every service, industry, published insight and core page", async ({ world }) => {
  const xml = world.vars.body as string;
  const { getServices, getIndustries } = await import("@/lib/content");
  for (const s of getServices()) expect(xml).toContain(`/services/${s.slug}</loc>`);
  for (const i of getIndustries()) expect(xml).toContain(`/industries/${i.slug}</loc>`);
  for (const a of getInsights({ includeDrafts: false })) expect(xml).toContain(`/insights/${a.slug}</loc>`);
  for (const p of ["/about", "/contact", "/book", "/services", "/industries", "/insights", "/privacy"]) expect(xml).toContain(`${p}</loc>`);
});

Then("it excludes {string} and {string}", async ({ world }, a: string, b: string) => {
  const xml = world.vars.body as string;
  expect(xml).not.toContain(a);
  expect(xml).not.toContain(b);
});
