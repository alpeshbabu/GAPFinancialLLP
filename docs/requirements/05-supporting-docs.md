# GAP Financial Website — Supporting Documents

## 1. Delivery Roadmap

| Phase | Name | Features | Outcome | Relative size |
|---|---|---|---|---|
| 0 | Pre-build decisions (owner tasks) | — | Domain bought, firm name/CBA registration confirmed, logo/wordmark, headshot, Resend domain verified, copy approvals started | S (owner time) |
| 1 | **MVP launch** | FR-1, FR-2, FR-3, FR-4, FR-6, FR-7, FR-8, FR-9, FR-11 | A credible site with all 6 services + 7 industries, live custom booking with guaranteed single booking per slot, notifications, admin console, legal pages | L |
| 1.1 | Fast follow | FR-5, FR-10 | Insights blog with 3 seed articles; client self-service cancel/reschedule | M |
| 2 | Calendar & polish | FR-12 | Google Calendar sync with Meet links and busy-time blocking; Sentry; data-retention purge cron; OG image generation per page | M |
| 3 | Client experience (future) | — (new FRs) | Link to practice-management portal (TaxDome/Karbon/Canopy), engagement-letter e-sign, pricing/packages page, newsletter, Spanish/Gujarati pages | TBD |

Release gate for Phase 1: all `@FR-1,2,3,4,6,7,8,9,11` Gherkin scenarios pass in CI, Lighthouse targets met (PRD G5), principal sign-off on every page's copy and every credential claim, legal pages reviewed.

## 2. Risks & Mitigations

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-1 | Double booking from race conditions or UI-only checks | Med | High | DB UNIQUE on `activeSlotKey`; P2002 → 409; concurrency test in CI (parallel POSTs) |
| R-2 | Time-zone / DST bugs show wrong times to out-of-state clients | Med | High | Store UTC; pure slot engine with unit tests across the March/November DST transitions and for ET/CT/MT/AZ/HI zones; show Pacific alongside client time in emails |
| R-3 | Advertising-rule non-compliance (firm name not registered with CBA, license status, "CPA" misuse, unapproved claims) | Med | High | Phase 0 owner check: active license + CBA firm registration/fictitious name; footer license statement; `approved` flag gates every claim; no guarantees language |
| R-4 | Clients send sensitive tax data through forms/email | Med | High | Field-level warnings; no file uploads in R1; privacy policy; future secure portal (Phase 3) |
| R-5 | Spam/bot bookings fill the calendar | Med | Med | Honeypot + signed form-timing token + Postgres-backed IP rate limit + per-email active-booking cap; Turnstile can be switched on by setting its keys; admin can cancel quickly |
| R-6 | Confirmation emails land in spam | Med | Med | Verified Resend domain with SPF, DKIM, DMARC; plain-text part; consistent from-address; emailStatus tracking |
| R-7 | Thin or generic content undermines the "advanced" positioning | Med | High | Detailed per-service template (02 §FR-2); copy drafted from the principal's real experience; principal review |
| R-8 | Custom booking costs more to maintain than an off-the-shelf scheduler | Low | Med | Small, well-tested domain module; Google sync deferred; can swap to Cal.com later without changing marketing pages |
| R-9 | Availability edits orphan existing bookings | Low | Med | Never auto-cancel; save shows affected-bookings warning (US-9.3) |
| R-10 | Firm runs Google Calendar separately before FR-12 → conflicts | Med | Med | Admin uses blackouts for known conflicts; prioritize FR-12 if conflicts occur |
| R-11 | Next.js/Prisma major-version churn during build | Low | Low | Pin versions in `package.json`; Renovate later |
| R-12 | Vercel Hobby plan only allows daily crons, so the hourly 24 h reminder can't run as specified | Med | Low | Use Vercel Pro, or run a daily cron (e.g. 08:00 PT) that reminds every un-reminded booking starting in the next 36 h; documented in 06 §5 |

## 3. Glossary

| Term | Meaning |
|---|---|
| **Slot** | A 60-minute bookable interval starting on the hour (firm time zone), derived from availability rules |
| **Active booking** | A booking with status CONFIRMED; only one may exist per slot |
| **activeSlotKey** | DB column holding the slot's UTC ISO start while a booking is CONFIRMED; UNIQUE-indexed to prevent double booking |
| **Availability rule** | A weekly window (weekday + start/end minutes, firm TZ) during which slots are offered |
| **Blackout** | A date/time range when no slots are offered (vacation, deadlines) |
| **Minimum notice / horizon** | Earliest (now + 24 h) and latest (now + 30 days) bookable times |
| **Manage token** | Secret random string in the client's email link that authorizes viewing/cancelling/rescheduling one booking |
| **Monthly close** | The process of reconciling and finalizing the books for a month so financial statements are accurate |
| **Fractional CFO** | Part-time, outsourced chief-financial-officer services (planning, forecasting, strategy) |
| **13-week cash flow** | Rolling weekly cash forecast used to manage liquidity |
| **S-corp election** | IRS Form 2553 election letting an LLC/corporation be taxed as an S corporation |
| **CBA** | California Board of Accountancy, which licenses CPAs and regulates CPA firm advertising |
| **CCPA/CPRA** | California consumer privacy laws governing personal-data collection and rights |
| **Circular 230** | Treasury regulations governing practice before the IRS; the source of standard tax-advice disclaimers |
| **SSG** | Static site generation: pages rendered to HTML at build time |
| **Turnstile** | Cloudflare's privacy-friendly CAPTCHA alternative (optional in this project) |
| **.ics** | iCalendar file that adds an event to any calendar app |
