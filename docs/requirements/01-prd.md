# GAP Financial Website — Product Requirements Document (PRD)

**Status:** Draft v0.1 for review · **Date:** 2026-11-30 · **Owner:** Alpesh (partner) · **Approver:** Gayatri Patel, CPA (principal)

---

## 1. Overview / Vision

GAP Financial is a California CPA firm (planned as an LLP) serving small and mid-sized businesses and individuals across the U.S., fully remote. The website is the firm's main way to win clients. It should feel professional and modern, explain each service in real depth, and turn a visitor into a booked 1-hour consultation without any back-and-forth email.

The site has two halves:

1. **A content-rich marketing site.** It covers six service lines, industry pages, the principal's credentials and an insights blog. The writing has the depth of an experienced corporate controller, not a generic accounting template.
2. **A custom consultation-booking system.** Visitors pick a 1-hour slot from a live calendar. Booked slots turn gray and cannot be taken. The firm manages availability and bookings from a small private admin console.

## 2. Problem Statement

The firm is new, with no web presence, brand, or way to collect leads. Prospects for small-business accounting usually compare several firms online and choose whoever explains their situation clearly and is easy to book. Generic CPA template sites:

- describe services in one vague paragraph ("we offer bookkeeping"), so a business owner can't tell whether the firm understands monthly close, cost accounting or multi-entity work;
- send prospects to a "contact us" form, then an email exchange to find a meeting time, and lose leads along the way;
- don't show the principal's distinctive background: 16+ years of controller and division-finance leadership in manufacturing, SAP rollouts, a month-end close cut from 5 days to 2, and working capital improved from 95 to 36 days.

## 3. Goals & Success Metrics

| # | Goal | Metric (measured in Vercel Analytics + DB) | Target (first 6 months after launch) |
|---|------|---------------------------------------------|----------------------------------------|
| G1 | Turn visitors into consultations | Booking conversion = confirmed bookings ÷ unique visitors | ≥ 1.5% |
| G2 | Easy booking | Median time from opening `/book` to confirmed booking | < 2 minutes |
| G3 | Zero double-bookings | Count of two active bookings on the same slot | 0 (enforced by DB constraint) |
| G4 | Credibility via depth | Avg. engaged time on service pages | ≥ 90 seconds |
| G5 | Fast and findable | Lighthouse Performance / Accessibility / SEO / Best Practices on mobile | ≥ 95 / 100 / 100 / 100 |
| G6 | Inquiries are never lost | Inquiry + booking notification email delivery rate | 100% (logged; failures alert admin) |

## 4. Target Users / Personas

| Persona | Who | Goal | Frustration today |
|---|---|---|---|
| **P1 — Small-business owner** | Owner of a $500K–$20M revenue business (manufacturing, construction, real estate, retail, healthcare practice, hospitality, nonprofit) with a part-time or no in-house accountant | Clean books, payroll handled, a reliable monthly P&L, a tax strategy, and someone to call | Their bookkeeper only "does data entry", there are no real financials, tax season is chaotic, and they don't know what a CFO would do for them |
| **P2 — New founder** | Starting an LLC/S-corp/partnership | Set up the right entity, EIN, state registrations, payroll and books from day one | Confusing choices (LLC vs S-corp election) and fear of getting it wrong |
| **P3 — Mid/high-income individual** | Professional or property owner with complex returns | Tax planning and preparation | Their current preparer only files returns and never plans ahead |
| **P4 — Firm admin (Gayatri / staff)** | GAP Financial principal or assistant | See upcoming consultations, set availability, block vacation, read inquiries | Email ping-pong scheduling and missed leads |

## 5. Scope

### In scope (Release 1)
- Marketing site: home, services hub plus **6 service detail pages**, industries hub plus **7 industry pages**, about/credentials, insights blog (MDX), contact form, legal pages.
- **Custom consultation booking:** 1-hour slots, firm availability rules, booked slots grayed out and not selectable, guaranteed single booking per slot, client sees times in their own time zone.
- Booking notifications: confirmation emails to client and firm with a calendar (.ics) attachment, plus a 24-hour reminder.
- Client self-service cancel/reschedule through a secure link (Should).
- Admin console (magic-link sign-in, allow-listed emails only): bookings list, cancel/mark complete/no-show, weekly availability, blackout dates, inquiries list.
- SEO (metadata, sitemap, JSON-LD `AccountingService`), analytics, CA-compliant legal/disclaimer pages.

### Out of scope / later
- **Client portal** (secure document upload, e-signature, invoicing, messaging). Clients must never upload tax documents through this site. Phase 3 will link to a practice-management portal (TaxDome / Karbon / Canopy, to be decided).
- Online payments / paid consultations.
- Google Calendar two-way sync (FR-12, Phase 2).
- Multiple staff calendars / round-robin booking (data model allows it later).
- Pricing calculator, live chat, newsletter automation, Spanish/Gujarati localization.
- Audit/attest services (the firm does not offer them and the site must not imply it does).

## 6. Features

| ID | Feature | Description | Priority | Persona |
|----|---------|-------------|----------|---------|
| FR-1 | Site shell & home page | Global header/nav, footer, home page with value proposition, service and industry highlights, credentials strip, process, CTA to book | Must | P1, P2, P3 |
| FR-2 | Services hub & 6 service pages | Bookkeeping & Monthly Close · Payroll · P&L & Financial Statement Development · Controller & Fractional CFO · Tax Planning & Preparation · New Entity Setup. Each page has the same detailed structure (see 02 §FR-2) | Must | P1, P2, P3 |
| FR-3 | Industries hub & 7 industry pages | Manufacturing · Construction · Real Estate & Property Mgmt · Retail & E-commerce · Healthcare Practices · Nonprofit · Hospitality | Must | P1 |
| FR-4 | About & credentials | Firm story, principal bio and credentials, approach/values, how engagements work | Must | P1, P2, P3 |
| FR-5 | Insights (blog) | MDX articles with categories, reading time, related services, Circular 230-style disclaimer | Should | P1, P2, P3 |
| FR-6 | Contact / inquiry form | Validated form that saves the inquiry, emails the firm, and is spam-protected | Must | P1, P2, P3 |
| FR-7 | Consultation booking calendar | Live 1-hour slot calendar; booked slots grayed and disabled; one booking per slot guaranteed; client time zone display | Must | P1, P2, P3 |
| FR-8 | Booking notifications | Confirmation emails + .ics to client and firm; 24-hour reminder; cancellation emails | Must | P1, P2, P3, P4 |
| FR-9 | Admin console | Magic-link login; bookings list and actions; weekly availability; blackouts; booking settings; inquiries | Must | P4 |
| FR-10 | Client cancel / reschedule | Tokenized manage-booking link; cancel or move to another open slot, with a cutoff | Should | P1, P2, P3 |
| FR-11 | Compliance, legal, SEO & analytics | Privacy policy (CCPA), terms, professional disclaimer, accessibility statement, license/firm disclosure, metadata, sitemap, JSON-LD, analytics, cookie-light | Must | All |
| FR-12 | Google Calendar sync | Booked consultations create events (with Google Meet link) on the firm calendar; busy events block slots | Could (Phase 2) | P4 |

### Service catalog (content scope for FR-2)

| Slug | Service | Core inclusions (page must cover) |
|---|---|---|
| `bookkeeping-monthly-close` | Bookkeeping & Monthly Close | Transaction coding, bank/credit-card reconciliations, AP/AR, accruals and prepaids, month-end close checklist, close calendar (target close by business day 10, or day 5 for premium), QuickBooks Online / Xero |
| `payroll` | Payroll | Payroll setup and processing (Gusto / ADP / QuickBooks Payroll), federal/state payroll tax filings, W-2/1099, multi-state employees, new-hire reporting, payroll journal entries reconciled to GL, CA-specific compliance |
| `financial-statements` | P&L & Financial Statement Development | Chart of accounts design, P&L, balance sheet and cash-flow statements, departmental/job/product-line P&Ls, gross margin and cost accounting, monthly management reporting package, KPI dashboards, lender-ready statements (compiled statements excluded unless separately engaged) |
| `fractional-cfo` | Controller & Fractional CFO | Budgeting and rolling forecasts, 13-week cash flow, working-capital improvement, internal controls, ERP selection/implementation, M&A due diligence support, board/lender reporting, close acceleration |
| `tax-planning-preparation` | Tax Planning & Preparation | Business returns (1120, 1120-S, 1065), individual (1040), multi-state, estimated tax planning, entity/S-corp election analysis, year-end planning meetings, IRS/FTB notice response |
| `new-entity-setup` | New Entity Setup | Entity type comparison (LLC, S-corp election, C-corp, partnership), coordination with an attorney for formation documents, EIN, state registrations (CA SOS, FTB, EDD), sales-tax permits, bank/accounting system and chart-of-accounts setup, payroll setup, first-year compliance calendar |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 Performance | Mobile Lighthouse Performance ≥ 95 on Home, a Service page and Book; LCP < 2.0 s on 4G; marketing pages statically generated (SSG). |
| NFR-2 Accessibility | WCAG 2.2 AA. The calendar is fully keyboard-operable; booked slots are announced as "Booked, unavailable"; status is never shown by color alone (grayed slots also carry a text label/strikethrough). |
| NFR-3 Booking integrity | At most one active (CONFIRMED) booking per slot, enforced by a **database unique constraint**, not just UI state. Concurrent requests for one slot → exactly one 201, the rest 409. |
| NFR-4 Time zones | All times stored in UTC. Firm availability is defined in `America/Los_Angeles`. Clients see slots in their browser time zone with a visible label and can switch zones. DST transitions are handled correctly. |
| NFR-5 Security | HTTPS only; security headers (CSP, HSTS, X-Frame-Options); Zod validation on every input; rate limiting on public POST endpoints (≤ 5/min/IP); native spam checks on booking and contact forms (honeypot, signed form-timing token ≥ 3 s / ≤ 2 h old, per-IP rate limit stored in Postgres; Cloudflare Turnstile optional when its keys are set); admin routes require an authenticated, allow-listed session; manage-booking tokens are random 32-byte values stored hashed. |
| NFR-6 Privacy | Collect only name, email, phone (optional), company (optional), service interest, short message. Forms tell users not to submit SSNs, tax IDs or financial account numbers. CCPA-compliant privacy policy. No third-party ad trackers; analytics are cookieless (Vercel Analytics). |
| NFR-7 Reliability | 99.9% availability (Vercel + Neon). Daily DB backups (Neon PITR). Email send failures are logged and retried once, then surfaced in admin. |
| NFR-8 SEO | Unique title/description per page, canonical URLs, `sitemap.xml`, `robots.txt`, JSON-LD (`AccountingService`, `Person`, `Article`, `FAQPage` on service pages), Open Graph images. |
| NFR-9 Content governance | All marketing copy lives in MDX/TS content files in the repo, so copy changes need no component edits. The principal must approve every claim about credentials and results before launch. |
| NFR-10 Regulatory | The site meets California Board of Accountancy (CBA) advertising rules: firm name as registered with the CBA, "CPA" used only for licensees, no false or misleading claims, no guarantees of tax outcomes. |

## 8. Open Questions & Assumptions

### Assumptions (inferred; veto any)
| # | Assumption |
|---|---|
| A1 | Legal/display name is **"GAP Financial LLP"** and the firm name is (or will be) registered with the CBA. |
| A2 | Gayatri Patel, CPA is the only bookable advisor in Release 1. All bookings go to one firm calendar. |
| A3 | Default availability is **Mon–Fri, 9:00–12:00 and 13:00–17:00 Pacific** (7 one-hour slots per day, noon blocked for lunch), editable in admin. |
| A4 | Booking window: **≥ 24 h notice**, up to **30 days** ahead. Max **2 future active bookings per email**. Client cancel/reschedule allowed until **12 h** before start. |
| A5 | Consultations are free, 60 minutes, held by video call. Release 1 confirmation emails include a fixed meeting link from env `MEETING_URL` (e.g. a personal Google Meet/Zoom room). Per-booking Meet links come with FR-12. |
| A6 | Booked slots are shown as **gray, disabled, labelled "Booked"**. Slots outside availability or inside the notice window are not shown at all. Booker identity is never exposed. |
| A7 | Admin sign-in uses **email magic link** (Better Auth + Resend) restricted to admins seeded from `ADMIN_EMAILS`. No public registration. |
| A8 | Stack defaults not chosen explicitly: Neon Postgres, Prisma, Resend, Playwright + playwright-bdd (see 06). Turnstile was made optional in favour of native spam checks (NFR-5). |
| A9 | No pricing shown in Release 1. CTAs are "Book a free consultation" / "Request a proposal". |
| A10 | Service-page copy is drafted from the catalog in §6 and the principal's stated background, then reviewed and approved by Gayatri before launch. |
| A11 | Visual direction: ultra-modern and warm-advisory. Deep navy/ink + warm accent, generous whitespace, editorial serif headings + clean sans body. |
| A12 | "New Entity Setup" is accounting and tax setup. Legal formation documents (operating agreements) are prepared with or by an attorney, and the page says so. |

### Open questions (with recommendation)
| # | Question | Recommendation |
|---|---|---|
| Q1 | Domain name? | Register `gapfinancial.com` or a variant (`gapfinancialcpa.com`) before build; needed for email (SPF/DKIM) and SEO. |
| Q2 | Should Alpesh appear on the About page as a (non-CPA) partner? | Optional. If listed, describe as "Partner, Operations & Technology", never with CPA-type titles. Confirm CBA rules for non-licensee owners on firm materials. |
| Q3 | Show starting prices or packages? | Not at launch; add a "How pricing works" section (fixed monthly fee, scoped after consult). |
| Q4 | Physical address on site? | **Resolved 2026-12-13:** business address is Suite 2A, 1101 N Mattis Ave, Champaign, IL 61821 (`firm.address` in `content/site.ts`). Shown in the footer, on Contact, in `PostalAddress` structured data and in every email footer. The firm still serves clients nationwide, remotely. |
| Q5 | Which practice-management portal later (TaxDome / Karbon / Canopy)? | Decide in Phase 3; doesn't block Release 1. |
| Q6 | Should the booking form collect a few qualification fields (annual revenue band, entity type)? | Yes, optional dropdowns. They help prep the call and cost little friction. Included as optional fields in the spec. |
| Q7 | Logo / brand assets exist? | If not, Phase 0 includes a simple wordmark (with "GAP" set in the serif) and a color system. |
