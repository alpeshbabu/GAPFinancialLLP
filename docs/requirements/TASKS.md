# GAP Financial Website — Build Backlog

Work top to bottom. Each ticket is one focused session. "Done when" is objective: named scenarios pass, contract matches, `pnpm lint && pnpm typecheck && pnpm test` clean.
Legend: **Implements** → PRD feature / user stories. Gherkin files are in `tests/`.

---

## Phase 0 — Owner prerequisites (not agent work; track only)

### T-0 — Owner decisions & assets
- Phase: 0 · Owner: Alpesh / Gayatri
- Do: buy the domain (PRD Q1); confirm the CBA firm-name registration and active license (R-3); provide logo or approve a wordmark, headshot and approved credential/result claims; create Resend, Neon and Vercel accounts (Upstash and Cloudflare Turnstile optional); answer PRD Q2–Q4.
- Done when: values exist for every variable in `.env.example` and the PRD open questions are answered or explicitly deferred.

---

## Phase 1 — MVP

### T-1 — Scaffold project
- Implements: foundation (all)
- Depends on: —
- Do: `create-next-app` (TS, App Router, Tailwind 4, ESLint, pnpm); add Prettier, shadcn/ui init, `next/font` (serif heading + sans body per 04 §1), design tokens as CSS variables/Tailwind theme, the project structure from 06 §2, `.env.example`, `typecheck`/`test`/`test:e2e` scripts, Vitest and Playwright + playwright-bdd config pointing at `tests/*.feature`, GitHub Actions CI (lint, typecheck, unit, e2e on Postgres service).
- Done when: `pnpm dev` serves a placeholder page; CI is green; `bddgen` discovers all 12 feature files (steps may be pending).

### T-2 — Data layer
- Implements: FR-7, FR-9, FR-6 (data)
- Depends on: T-1
- Do: copy `spec/schema.prisma` to `prisma/schema.prisma`; add `prisma.config.ts` (DIRECT_URL for migrate); `lib/db.ts` singleton with `@prisma/adapter-neon` (or `@prisma/adapter-pg` locally); first migration; `prisma/seed.ts` that upserts BookingSettings(id=1), default rules (Mon–Fri 540–720 and 780–1020) and admin Users from `ADMIN_EMAILS`.
- Done when: `prisma migrate dev && prisma db seed` succeeds on a clean DB; a unit test confirms that inserting two CONFIRMED bookings with the same `activeSlotKey` throws P2002.

### T-3 — Layout, navigation, footer, 404
- Implements: FR-1 (US-1.2), FR-11 (footer part of US-11.1)
- Depends on: T-1
- Do: `content/site.ts` (nav, services/industries lists, firm info, licensing statement); Header with Services/Industries dropdowns; accessible mobile Sheet menu; Footer; skip link; `not-found.tsx`; security headers in `next.config.ts`.
- Done when: `site-shell-home.feature` scenarios "Desktop header navigation", "Mobile menu is accessible" and "Unknown URL shows branded 404" pass; the footer legal-links part of `compliance-seo.feature` passes once T-12 exists.

### T-4 — Content system
- Implements: FR-2, FR-3, FR-4, FR-5 (infrastructure)
- Depends on: T-1
- Do: `@next/mdx` + loaders in `lib/content.ts` for `content/{services,industries,insights}/*.mdx`; Zod frontmatter schemas in `content/schemas.ts` (service: slug, title, summary, outcome, whoFor[], included{group,items[]}[], process[], deliverables[], tools[], faq[], relatedServices[], relatedIndustries[], seo{title,description}); the build fails on invalid frontmatter; MDX component map (Callout, Checklist, Stepper).
- Done when: unit tests show a malformed frontmatter file fails validation; a sample service renders.

### T-5 — Service pages + content for all 6 services
- Implements: FR-2 (US-2.1, US-2.2, US-2.3)
- Depends on: T-3, T-4
- Do: `/services` hub and `/services/[slug]` template (04 SCR-2, SCR-3) with `generateStaticParams`, metadata, FAQPage JSON-LD, sticky in-page nav, CTA → `/book?service=<SLUG>`. Draft **all 6 MDX files** from the PRD §6 catalog: 900–1,400 words each, specific and plain-English, no outcome guarantees, scope notes for New Entity Setup (attorney) and Financial Statements (no attest). Mark each file `reviewed: false` until the principal approves.
- Done when: `services.feature` passes (all 6 outline rows); Lighthouse SEO = 100 on a service page.

### T-6 — Industry pages + content for 7 industries
- Implements: FR-3 (US-3.1)
- Depends on: T-5
- Do: `/industries` hub + `/industries/[slug]` template (SCR-4, SCR-5); 7 MDX files (500–900 words; challenges, how we help mapped to services, industry KPIs, related services). Manufacturing is the most detailed.
- Done when: `industries.feature` passes.

### T-7 — About page
- Implements: FR-4 (US-4.1)
- Depends on: T-3, T-4
- Do: `content/about.ts` with typed claims carrying `approved: boolean`; render only approved claims; Person JSON-LD; portrait via `next/image`.
- Done when: `about.feature` passes.

### T-8 — Home page
- Implements: FR-1 (US-1.1)
- Depends on: T-5, T-6, T-7
- Do: all home sections per 04 SCR-1, using the content sources (no duplicated copy); the insights section hides when there are none; subtle reveal motion respecting reduced motion.
- Done when: `site-shell-home.feature` passes in full; mobile Lighthouse Performance ≥ 95.

### T-9 — Slot engine (pure domain)
- Implements: FR-7 (US-7.1, US-7.2)
- Depends on: T-2
- Do: `lib/booking/tz.ts`, `lib/booking/slots.ts` with `generateSlots()` and `isSlotOffered()` exactly as in 03 §1/§3 (no I/O, `now` injected). Unit tests: default rules → 7 slots/day; min notice; horizon; blackouts (partial and full day); booked marking; DST transition days (2nd Sunday of March, 1st Sunday of November); rendering for America/New_York, America/Phoenix, Pacific/Honolulu; misaligned starts rejected.
- Done when: ≥ 95% line coverage on `lib/booking/slots.ts`; all unit tests pass.

### T-9a — Email foundation
- Implements: FR-8 (infrastructure)
- Depends on: T-1
- Do: `lib/email.ts` (Resend client, send-with-retry-once, returns status), `lib/ics.ts` (UID = booking id, SEQUENCE support), React Email base layout with brand tokens + plain-text fallback; a test transport that captures emails for e2e.
- Done when: unit tests generate a valid .ics whose DTSTART matches the input UTC instant.

### T-10 — Availability API + booking API
- Implements: FR-7 (US-7.1, US-7.2, US-7.3)
- Depends on: T-9, T-9a
- Do: `GET /api/availability` and `POST /api/bookings` per `spec/openapi.yaml` and the 03 §3 algorithm; shared Zod schemas in `lib/validation/booking.ts`; `lib/bot-check.ts` + `lib/form-token.ts` + `GET /api/form-token` (Turnstile optional via `lib/turnstile.ts`); `lib/rate-limit.ts` (Upstash or the `RateLimitHit` table); token generation + SHA-256 hashing; P2002 → 409 SLOT_TAKEN; booked slots never expose PII.
- Done when: the API-level scenarios in `consultation-booking.feature` pass, including "Concurrent requests for the same slot"; responses validate against the OpenAPI schemas (contract test).

### T-11 — Booking UI
- Implements: FR-7 (US-7.1, US-7.2, US-7.3)
- Depends on: T-10
- Do: `/book` per 04 SCR-10: MonthCalendar (grid keyboard nav), SlotList (radiogroup; booked = gray `#E5E7EB`/`#4B5563`, strikethrough, "Booked" badge, `aria-disabled`), TimezoneSelect (defaults to the browser), BookingForm (react-hook-form + shared Zod, form-timing token, honeypot, optional Turnstile), `?service=` preselect, refetch on focus and every 60 s, 409 handling that keeps inputs, loading/empty/error states, `/book/requested` (SCR-11, "request received").
- Done when: `consultation-booking.feature` passes in full; axe finds no violations on `/book`.

### T-12 — Booking notifications + reminders
- Implements: FR-8 (US-8.1, US-8.2, US-8.3)
- Depends on: T-10, T-9a
- Do: templates: client request-received, firm request alert (confirm/decline links), client confirmation (with .ics), firm calendar invitation (METHOD:REQUEST), decline, reminder, cancellation; send via `after()` after the 201 and record `emailStatus`; `GET /api/cron/reminders` (CRON_SECRET, idempotent via `reminderSentAt`, retries FAILED emails); `vercel.json` cron (hourly on Pro; daily 36 h window on Hobby, per 06 §5); `GET /api/bookings/{id}/ics`.
- Done when: `booking-notifications.feature` passes.

### T-13 — Contact form
- Implements: FR-6 (US-6.1)
- Depends on: T-3, T-9a, T-2
- Do: `/contact` per SCR-9; `POST /api/inquiries` per the contract; firm notification email; honeypot returns 201 silently; rate limit.
- Done when: `contact-inquiry.feature` passes.

### T-14 — Admin auth + shell
- Implements: FR-9 (US-9.1)
- Depends on: T-2, T-9a
- Do: Better Auth with Prisma adapter + `magicLink({ disableSignUp: true, expiresIn: 900, sendMagicLink → Resend })`; `/api/auth/[...all]`; `/admin/sign-in` (neutral message); `middleware.ts` guarding `/admin/**` and `/api/admin/**`; admin layout (sidebar, sign out); `noindex`.
- Done when: the US-9.1 scenarios in `admin-console.feature` pass.

### T-15 — Admin bookings & inquiries
- Implements: FR-9 (US-9.2, US-9.4)
- Depends on: T-14, T-12, T-13
- Do: `GET/PATCH /api/admin/bookings`, `GET/PATCH /api/admin/inquiries`; SCR-14 tables, tabs, search, detail Sheet, cancel dialog (sends the cancellation email, clears `activeSlotKey`), complete/no-show, email-failure warning icon, "New" inquiry badge.
- Done when: the US-9.2 and US-9.4 scenarios pass.

### T-16 — Admin availability & blackouts
- Implements: FR-9 (US-9.3)
- Depends on: T-14, T-9
- Do: `GET/PUT /api/admin/availability`, blackouts CRUD; SCR-15 weekly editor (no overlapping windows, end > start), settings form, blackout dialog, affected-bookings warning (never auto-cancel).
- Done when: the US-9.3 scenarios pass.

### T-17 — Legal pages, SEO & analytics
- Implements: FR-11 (US-11.1, US-11.2)
- Depends on: T-5, T-6, T-7, T-11
- Do: `/privacy`, `/terms`, `/disclaimer`, `/accessibility` as MDX drafts marked "requires principal/legal review"; `sitemap.ts`, `robots.ts`, default + per-page OG metadata, `AccountingService` JSON-LD in the root layout; Vercel Analytics + Speed Insights; `lib/analytics.ts` typed `track()` events (no PII).
- Done when: `compliance-seo.feature` passes; Lighthouse ≥ 95/100/100/100 on Home, a Service page and Book (mobile).

### T-18 — Launch hardening
- Implements: NFR-1…NFR-10
- Depends on: T-1 … T-17
- Do: full e2e run on a Vercel preview with a Neon branch; axe scan across all routes; CSP verified (Turnstile, analytics); Resend domain SPF/DKIM/DMARC verified; 404/500 pages; the principal signs off every content file (`reviewed: true`); production env vars set; seed production settings and admins.
- Done when: all `@FR-1,2,3,4,6,7,8,9,11` scenarios are green on the preview; launch checklist signed off by the owners.

---

## Phase 1.1 — Fast follow

### T-19 — Insights blog
- Implements: FR-5 (US-5.1, US-5.2)
- Depends on: T-4, T-17
- Do: `/insights` index with category filter (URL param), `/insights/[slug]` with reading time, related service card, disclaimer box, Article JSON-LD; drafts excluded in production; 3 seed articles (800–1,200 words each) marked `draft: true` until approved; home "Latest insights" activates.
- Done when: `insights.feature` passes.

### T-20 — Client manage booking (cancel / reschedule)
- Implements: FR-10 (US-10.1, US-10.2)
- Depends on: T-11, T-12
- Do: manage endpoints per contract (token hashed lookup; cutoff check; reschedule in one interactive transaction); `/book/manage/[token]` (SCR-12) reusing the SlotList; cancellation/reschedule emails with an updated .ics (SEQUENCE+1); manage links in the confirmation/reminder emails.
- Done when: `client-manage-booking.feature` passes.

---

## Phase 2

### T-21 — Google Calendar sync
- Implements: FR-12 (US-12.1)
- Depends on: T-16, T-20
- Do: OAuth connect/callback, encrypted token storage (`CalendarConnection`), event create/update/delete with conferenceData (Meet), free/busy merged into `generateSlots(busy)`, failure banner + graceful fallback.
- Done when: `google-calendar-sync.feature` passes against a mocked Google API.
