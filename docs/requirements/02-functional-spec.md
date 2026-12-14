# GAP Financial Website — Functional Specification

Feature IDs match [01-prd.md](01-prd.md). Each acceptance criterion is mirrored as a scenario in `tests/<feature>.feature`.

Roles: **Visitor** (anonymous prospect), **Client** (a visitor who has booked; identified only by their manage-booking token), **Admin** (allow-listed firm user).

---

## FR-1 Site shell & home page

**Description.** The global layout (header, mobile nav, footer) and the home page. The home page has to communicate in about five seconds: *who* (CPA firm, controller-level expertise), *for whom* (small/mid businesses and individuals, nationwide), *what* (six services) and *next step* (book a free 1-hour consultation).

**Home page sections (in order):** Hero (headline, subhead, primary CTA "Book a free consultation", secondary "Explore services") → Credentials strip (CPA · 20+ yrs finance · 16 yrs controller/division finance · SAP/ERP) → Services grid (6 cards) → "Why GAP" (3–4 differentiators with proof points) → Industries strip (7) → How we work (4 steps: Consult → Proposal → Onboard → Monthly cadence) → Results/outcomes (approved stats) → Latest insights (3) → Final CTA band → Footer.

**US-1.1** — As a visitor, I want to understand what GAP Financial does and how to start within seconds, so that I can decide whether to stay.
```
Given I open the home page on a phone or desktop
When the page loads
Then I see the firm name, a headline describing the offer, and a "Book a free consultation" button above the fold
And the button links to /book
```
```
Given I scroll the home page
When I reach the services section
Then I see exactly six service cards, each linking to its service page
```

**US-1.2** — As a visitor, I want consistent navigation on every page, so that I can reach services, industries, about, insights, contact and booking from anywhere.
```
Given I am on any public page at a viewport ≥ 1024px
When I look at the header
Then I see links to Services (with a dropdown listing all 6), Industries, About, Insights, Contact and a "Book a consultation" button
```
```
Given I am on any public page at a viewport < 1024px
When I open the menu button
Then a full-screen menu shows the same links, focus is trapped inside it, and Escape closes it
```
```
Given I request a URL that does not exist
When the page renders
Then I see a branded 404 page with links to Home, Services and Book, and the HTTP status is 404
```

---

## FR-2 Services hub & six service pages

**Description.** `/services` lists all six services. Each `/services/[slug]` page uses one detailed template, so every service is explained in the same depth:

1. Hero: service name, one-sentence outcome, CTA
2. "Who this is for" (3–4 situations)
3. "What's included" (grouped checklist, 8–15 items)
4. "How it works" (numbered process with cadence, e.g. close calendar)
5. "Deliverables you receive" (e.g. monthly reporting package contents)
6. "Tools we work in" (logos-as-text: QuickBooks Online, Xero, Gusto, ADP, NetSuite, SAP…)
7. Related services and industries
8. FAQ (4–6 Q&As, emitted as FAQPage JSON-LD)
9. CTA band → `/book?service=<slug>`

Services: `bookkeeping-monthly-close`, `payroll`, `financial-statements`, `fractional-cfo`, `tax-planning-preparation`, `new-entity-setup`. Content lives in `content/services/<slug>.mdx` with typed frontmatter.

**US-2.1** — As a business owner, I want to browse all services in one place, so that I can see what the firm covers.
```
Given I open /services
When the page loads
Then I see six services, each with a name, a one-line summary and a "Learn more" link to /services/<slug>
```

**US-2.2** — As a business owner, I want a detailed page for each service, so that I can judge whether the firm really understands my need.
```
Given I open /services/payroll
When the page loads
Then I see the sections Who this is for, What's included, How it works, Deliverables, Tools, FAQ and a booking CTA
And the page has a unique <title> and meta description
And the FAQ is present as FAQPage JSON-LD
```
```
Given I open /services/unknown-service
When the page renders
Then I get the 404 page
```

**US-2.3** — As a visitor, I want the booking CTA on a service page to remember which service I was reading about, so that I don't re-enter it.
```
Given I am on /services/new-entity-setup
When I click "Book a consultation about New Entity Setup"
Then I land on /book with "New Entity Setup" preselected as the service interest
```

**Edge cases.** The New Entity Setup page includes a visible note: "Legal formation documents are prepared by or with your attorney." The Financial Statements page states that compiled/reviewed/audited statements are not offered unless separately engaged (no attest work).

---

## FR-3 Industries hub & seven industry pages

**Description.** `/industries` and `/industries/[slug]` for `manufacturing`, `construction`, `real-estate`, `retail-ecommerce`, `healthcare-practices`, `nonprofit`, `hospitality`. Template: industry challenges (4–6), how GAP helps (mapped to services), industry-specific KPIs we report (e.g. construction: WIP schedule, over/under billings; manufacturing: standard cost variance, inventory turns), relevant services, CTA. Manufacturing is the flagship page because it matches the principal's background.

**US-3.1** — As a business owner in a specific industry, I want a page about my industry, so that I trust the firm knows my accounting specifics.
```
Given I open /industries/construction
When the page loads
Then I see industry challenges, industry KPIs, at least two linked relevant services, and a booking CTA
```
```
Given I open /industries
When the page loads
Then I see seven industry cards linking to their pages
```

---

## FR-4 About & credentials

**Description.** `/about`: firm story and mission; principal profile (Gayatri Patel, CPA — photo, bio, credentials: California CPA, BS Accounting Cal Poly Pomona, 16 years at a global medical-device manufacturer as Controller → Director of Finance → Division Director of Finance, interim GM, SAP implementation lead); career outcomes (close cut 5→2 days; working capital 95→36 days), *shown only once approved*; values/approach; "What working with us looks like"; languages (English, Gujarati); CTA. Optional partner card (see PRD Q2).

**US-4.1** — As a prospect, I want to see who will actually do my accounting and their credentials, so that I can trust them with my finances.
```
Given I open /about
When the page loads
Then I see the principal's name with "CPA", a photo with alt text, a bio, and a credentials list
And the page includes Person JSON-LD for the principal
```
```
Given a credential or result claim is marked approved: false in content/about.ts
When the site is built
Then that claim is not rendered
```

---

## FR-5 Insights (blog)

**Description.** `/insights` index (newest first, category filter: Tax, Bookkeeping, Payroll, CFO Strategy, Business Setup) and `/insights/[slug]` articles from `content/insights/*.mdx` (frontmatter: title, description, date, category, relatedServices, draft). Each article shows reading time, related services and a standard disclaimer ("This article is general information, not tax or legal advice…"). Launch with 3 seed articles (e.g. "LLC vs S-Corp: when the election pays off", "What a real month-end close looks like", "13-week cash flow forecasts for small businesses").

**US-5.1** — As a visitor, I want to read practical articles, so that I learn something and see the firm's expertise.
```
Given there are published articles
When I open /insights
Then I see article cards sorted newest first with title, date, category and reading time
```
```
Given I select the category "Tax"
When the list updates
Then only Tax articles are shown and the URL contains ?category=tax
```
```
Given an article has draft: true
When the site is built for production
Then that article is not listed and its URL returns 404
```

**US-5.2** — As a reader, I want each article to point to the related service and include a disclaimer, so that I know the next step and the limits of the advice.
```
Given I open an article with relatedServices ["tax-planning-preparation"]
When I reach the end of the article
Then I see a disclaimer box and a card linking to /services/tax-planning-preparation
```

---

## FR-6 Contact / inquiry form

**Description.** `/contact` has firm contact info (email, phone, service area "Nationwide, remote"), a form, and a nudge to book directly. Fields: name*, email*, phone, company, service interest (select: 6 services + "Other"), message* (20–2000 chars), consent checkbox* ("I agree to be contacted; I will not include SSNs or account numbers"). Spam checks: honeypot + signed form-timing token (Turnstile optional, NFR-5). On submit: save `Inquiry`, email the firm, show a success state.

**US-6.1** — As a visitor, I want to send the firm a question, so that I can get help when I'm not ready to book.
```
Given I fill in all required fields validly and pass the spam check
When I submit the contact form
Then I see "Thanks — we'll reply within one business day"
And an Inquiry record is stored with status NEW
And the firm receives a notification email containing my details
```
```
Given I leave email empty or enter "abc"
When I submit
Then I see an inline error on the email field and nothing is stored
```
```
Given the same IP has submitted 5 inquiries in the last minute
When it submits again
Then the API responds 429 and the form shows "Too many attempts, please try again shortly"
```
```
Given the honeypot field is filled
When the form is submitted
Then the API responds 201 but no Inquiry is stored and no email is sent
```

---

## FR-7 Consultation booking calendar

**Description.** `/book` is a two-step flow.

**Step 1 — Pick a time.** A month calendar (dates with ≥1 open slot are emphasized; dates with none are muted) and a day panel listing 1-hour slots for the selected date. Slot states:

| State | Shown? | Look | Selectable |
|---|---|---|---|
| Available | yes | white card, navy border, time label | yes |
| Booked | yes | **gray fill, struck-through time, "Booked" label**, `aria-disabled="true"` | **no** |
| Outside availability / blackout / inside notice window / beyond horizon | no | — | — |

A time-zone selector defaults to the browser zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`), e.g. "Times shown in Eastern Time (New York) · change".

**Step 2 — Your details.** Name*, email*, phone, company, service interest* (preselected from `?service=`), optional annual revenue band and entity type, "What would you like to discuss?" (≤1000 chars), consent*, spam check (form-timing token; Turnstile optional). Submit → `POST /api/bookings`.

**Slot generation (server).** For each date in [now + minNotice, now + horizon]: take the AvailabilityRule windows for that weekday (firm time zone), cut them into 60-minute slots aligned to the hour, remove slots overlapping a BlackoutPeriod (or, Phase 2, Google busy time), then mark a slot `booked` if an active (PENDING or CONFIRMED) booking has the same `slotStart`.

**Request → confirmation.** A submitted booking is stored as **PENDING**: it holds the slot immediately, but the firm must confirm it (FR-9) before the client gets the calendar invite and meeting link. The firm can also decline it, which releases the slot. Nothing happens automatically: a request stays PENDING until the firm acts.

**Single-booking guarantee.** `Booking.activeSlotKey` (the ISO UTC start) has a UNIQUE index and is set while status is PENDING or CONFIRMED (null once declined or cancelled). The insert runs in a transaction; a unique violation (Prisma `P2002`) becomes **409 SLOT_TAKEN**. The server also re-validates that the slot is still inside availability, notice and horizon at submit time.

**US-7.1** — As a prospect, I want to see open 1-hour consultation slots, so that I can pick a time that suits me.
```
Given availability is Mon–Fri 09:00–12:00 and 13:00–17:00 America/Los_Angeles and there are no bookings
When I open /book and select next Tuesday
Then I see 7 available slots: 9, 10, 11 AM and 1, 2, 3, 4 PM Pacific, shown converted to my time zone
```
```
Given my browser time zone is America/New_York
When I view slots for a date
Then the 9:00 AM Pacific slot is labelled 12:00 PM and the page states times are in Eastern Time
```
```
Given the current time is Monday 10:00 Pacific and minimum notice is 24 hours
When I view Monday and Tuesday
Then no Monday slots are shown and Tuesday slots before 10:00 Pacific are not shown
```
```
Given a date is covered by a blackout period
When I view the calendar
Then that date is muted and shows "No availability"
```

**US-7.2** — As a prospect, I want booked slots grayed out and unselectable, so that I only try times that are actually free.
```
Given the Tuesday 10:00 Pacific slot has an active (PENDING or CONFIRMED) booking
When I view Tuesday
Then that slot is shown in gray with a strikethrough time and the label "Booked"
And clicking it or pressing Enter on it does nothing
And a screen reader announces it as "10:00 AM, booked, unavailable"
And no information about who booked it is present in the page or API response
```

**US-7.3** — As a prospect, I want to request an open slot with my details, so that the time is held for me while the firm confirms it.
```
Given I selected an available slot and entered valid details
When I submit the booking form
Then a Booking is stored with status PENDING for that slot (activeSlotKey set)
And I am taken to /book/requested showing the requested date and time in my time zone and that the firm will confirm it by email
And that slot now appears as Booked to every other visitor
```
```
Given another visitor booked the same slot after I loaded the page
When I submit my booking
Then the API responds 409 SLOT_TAKEN
And I see "Sorry — that time was just booked. Please choose another." with refreshed slots, and my form inputs are preserved
```
```
Given two booking requests for the same slot arrive at the same moment
When both are processed
Then exactly one succeeds with 201 and the other receives 409
```
```
Given I already have 2 future active (PENDING or CONFIRMED) bookings under my email
When I try to book a third
Then the API responds 422 BOOKING_LIMIT and I see a message with a link to manage my existing bookings
```
```
Given I submit a slotStart not aligned to an available slot (e.g. 10:30 or a Sunday)
When the API validates it
Then it responds 422 SLOT_UNAVAILABLE and nothing is stored
```

**Notes.** Calendar data loads via `GET /api/availability?from&to` (max 31-day range, `Cache-Control: no-store`). The client re-fetches when the tab regains focus and every 60 s while `/book` is open.

---

## FR-8 Booking notifications

**Description.** Transactional emails via Resend + React Email, branded and plain-text-friendly.

| Trigger | To | Content |
|---|---|---|
| Booking requested | Client | "Request received": date/time in client TZ (+ Pacific), manage link; no invite yet |
| Booking requested | Each team member with booking alerts on (`User.notifyBookings`; `BOOKING_NOTIFY_EMAILS` only if nobody is) | One email per member: all booking fields, **Confirm** / **Decline** buttons bound to that member (token-gated review page, no sign-in) and a link to the admin booking |
| Booking confirmed (by a team member) | Client | Date/time in client TZ (+ Pacific), who they'll meet (`assignedTo` name + title), meeting link, what to prepare (by service), manage link, .ics attachment (METHOD:PUBLISH) |
| Booking confirmed (by a team member) | The member who confirmed | Calendar invitation: .ics `METHOD:REQUEST` addressed to them, so the slot lands on their calendar (e.g. Google Workspace) |
| Booking confirmed (by a team member) | The other members on booking alerts | "X is taking this consultation": no action needed, no attachment |
| Booking declined (by the firm) | Client | Apology + link to pick another time; the internal reason is not shown |
| 24 h before start | Client | Reminder with meeting link + manage link |
| Cancelled (by client or admin) | Client + the assigned member (or everyone on alerts while unassigned) | Cancellation notice; client gets a rebook link |
| Rescheduled | Client + the assigned member (or everyone on alerts while unassigned) | Old → new time, updated .ics (same UID, SEQUENCE+1; firm copy METHOD:REQUEST). A PENDING request that is rescheduled stays PENDING and every member gets their personal review link again |
| Cancelled after confirmation | The assigned member | .ics `METHOD:CANCEL` so the calendar entry is removed |

**US-8.1** — As a client, I want a confirmation email with a calendar invite, so that I don't forget the meeting.
```
Given I requested a consultation
Then I receive a "request received" email with a manage-booking link and no calendar invite
When the firm confirms my request
Then I receive an email showing the time in my time zone, who I'll meet, the meeting link, a manage-booking link, and an .ics attachment whose DTSTART equals the booked slot in UTC
And the team member who confirmed receives a calendar invitation (METHOD:REQUEST) addressed to them for that slot
```
```
Given the email provider returns an error
When the confirmation send fails
Then the booking keeps its status (PENDING or CONFIRMED), the failure is recorded on the booking (emailStatus = FAILED), one retry is attempted, and the admin bookings list shows a warning icon
```

**US-8.2** — As the firm, I want every team member on booking alerts to be notified of each new request, so that whoever is free can confirm it quickly.
```
Given a booking is requested
When notifications are sent
Then each active team member with booking alerts on receives their own notification with the client's details, service interest and one-click Confirm / Decline links bound to them
```
```
Given team members Haresh (alerts on) and Quiet (alerts off)
When a booking is requested
Then Haresh and the owner each receive a personal notification (different review links) and Quiet receives none
```

**US-8.3** — As a client, I want a reminder the day before, so that I show up.
```
Given a CONFIRMED booking starts between 23 and 25 hours from now and has no reminder sent
When the hourly reminder cron runs
Then a reminder email is sent and reminderSentAt is set
And running the cron again does not send a second reminder
```

---

## FR-9 Admin console

**Description.** `/admin` (noindex). Sign-in by magic link; only emails in `ADMIN_EMAILS` may sign in. Sections: **Bookings** (requests/upcoming/past/cancelled tabs with a pending-requests count, filter by status, search by name/email; row actions: view, confirm, decline with internal reason, cancel with reason, mark Completed / No-show), **Availability** (weekly windows per weekday in firm TZ, booking settings: min notice, horizon, max active per email, cancel cutoff), **Blackouts** (date or datetime ranges with a label, e.g. "Tax deadline week"), **Inquiries** (list, mark Responded/Archived).

**US-9.1** — As an admin, I want to sign in securely, so that only the firm can see client details.
```
Given my email is in ADMIN_EMAILS
When I request a sign-in link at /admin/sign-in and click it within 15 minutes
Then I am signed in and see the bookings dashboard
```
```
Given an email not in ADMIN_EMAILS
When a sign-in link is requested for it
Then no email is sent and the page shows the same neutral message ("If this address is authorized, a link has been sent")
```
```
Given I am not signed in
When I open /admin/bookings or call GET /api/admin/bookings
Then the page redirects to /admin/sign-in and the API responds 401
```

**US-9.2** — As an admin, I want to see and manage bookings, so that I can prepare for and track consultations.
```
Given there are upcoming bookings
When I open /admin/bookings
Then I see them sorted by start time (Pacific) with client name, email, service interest and status
```
```
Given a PENDING consultation request
When I confirm it (from the Requests tab, choosing who takes it, or from my Confirm link in the alert email)
Then its status becomes CONFIRMED (confirmedAt and assignedTo set), activeSlotKey is unchanged, the client receives the confirmation email naming who they'll meet with the .ics invite, and the assigned member receives a METHOD:REQUEST invitation that blocks the slot on their calendar
```
```
Given a PENDING request that Gayatri and Haresh were both notified about
When Haresh confirms from his review link first
Then the booking is assigned to Haresh, he alone receives the calendar invitation, Gayatri is told Haresh took it, the client is told they'll meet Haresh, and Gayatri's link now answers 422 INVALID_STATE ("already confirmed by Haresh Patel")
```
```
Given a PENDING consultation request
When I decline it with the internal reason "Out of office"
Then its status becomes DECLINED, activeSlotKey is cleared, the slot shows as available on /book, and the client receives an email asking them to pick another time (the reason is not shown)
```
```
Given the review link in the alert email
When it is opened with a wrong token, or a request is decided a second time
Then the page responds 404 (wrong token) or the API responds 422 INVALID_STATE (already decided), and the booking is unchanged
```
```
Given an upcoming PENDING or CONFIRMED booking
When I cancel it with the reason "Conflict"
Then its status becomes CANCELLED, activeSlotKey is cleared, the slot shows as available on /book, and the client receives a cancellation email with a rebook link
```
```
Given a past CONFIRMED booking
When I mark it No-show
Then its status becomes NO_SHOW and it no longer appears in Upcoming
```

**US-9.3** — As an admin, I want to set weekly availability and block dates, so that clients only book when I'm free.
```
Given I set Friday availability to 09:00–12:00 only and save
When a visitor views a Friday on /book
Then only 9, 10 and 11 AM Pacific slots are offered
```
```
Given I add a blackout from Apr 13 00:00 to Apr 15 23:59 Pacific
When a visitor views those dates
Then no slots are offered on them
```
```
Given an existing PENDING or CONFIRMED booking falls inside a new blackout or outside new availability
When I save the change
Then the save succeeds, the booking is NOT cancelled automatically, and I see a warning listing the affected bookings
```
```
Given I enter an end time earlier than the start time
When I save
Then I see a validation error and nothing is saved
```

**US-9.4** — As an admin, I want to review contact inquiries, so that no lead is missed.
```
Given there are NEW inquiries
When I open /admin/inquiries
Then I see them newest first with a "New" badge, and I can mark each Responded or Archived
```

---

## FR-10 Client cancel / reschedule

**Description.** The request-received, confirmation and reminder emails contain `/book/manage/<token>`. A PENDING request can be withdrawn (cancelled) or moved by the client the same way; moving it keeps it PENDING. The page shows booking details with "Reschedule" (opens the same slot picker, excluding the current slot) and "Cancel" (optional reason). Allowed until `cancelCutoffHours` (default 12) before start; after that the page shows the firm email instead. Tokens are hashed at rest; an unknown token returns 404.

**US-10.1** — As a client, I want to cancel my consultation myself, so that the slot is freed.
```
Given I open a valid manage link more than 12 hours before my booking
When I confirm cancellation
Then the booking becomes CANCELLED, the slot shows as available on /book, and both the firm and I receive cancellation emails
```
```
Given I open a valid manage link less than 12 hours before my booking
When the page loads
Then the Cancel and Reschedule buttons are not shown and I see "Please email us to change this booking"
```
```
Given an invalid or unknown token
When I open /book/manage/<token>
Then I see a 404 page
```

**US-10.2** — As a client, I want to move my consultation to another time, so that I don't have to cancel and rebook.
```
Given a valid manage link outside the cutoff and an available target slot
When I choose the new slot and confirm
Then in a single transaction my booking's slotStart and activeSlotKey move to the new slot, the old slot becomes available, and I receive an updated invite
```
```
Given the target slot is booked by someone else at the moment I confirm
When the reschedule is processed
Then I get 409 SLOT_TAKEN and my original booking is unchanged
```

---

## FR-11 Compliance, legal, SEO & analytics

**Description.** Pages: `/privacy` (CCPA/CPRA: what is collected, why, retention of 24 months for leads, rights request email), `/terms`, `/disclaimer` (site content is general information; no CPA–client relationship until an engagement letter is signed; no tax outcome guarantees), `/accessibility`. Footer on every page: "© GAP Financial LLP · Certified Public Accountants · Licensed by the California Board of Accountancy" (exact text approved by the principal), plus links to the legal pages. SEO: metadata per page, `sitemap.xml` (marketing + published insights only), `robots.txt` disallowing `/admin` and `/book/manage`, JSON-LD. Analytics: Vercel Analytics + Speed Insights (cookieless); custom events `book_started`, `slot_selected`, `booking_requested`, `contact_submitted`.

**US-11.1** — As a visitor, I want clear privacy and disclaimer information, so that I know how my data is used and what the site's content means.
```
Given I am on any public page
When I look at the footer
Then I see links to Privacy, Terms, Disclaimer and Accessibility and the firm's licensing statement
```
```
Given I open /disclaimer
When the page loads
Then it states that no accountant–client relationship exists until an engagement letter is signed
```

**US-11.2** — As the firm, I want the site to be discoverable and measurable, so that marketing works.
```
Given the production build
When I request /sitemap.xml
Then it lists every service, industry, published insight and core page, and excludes /admin and /book/manage
```
```
Given I complete a booking
When the confirmation page loads
Then a booking_requested analytics event is recorded with the service interest and no personal data
```

---

## FR-12 Google Calendar sync (Phase 2)

**Description.** An admin connects a Google account (OAuth, scopes `calendar.events` + `calendar.freebusy`) on the Availability page. Then (a) each new booking creates an event on the chosen calendar with a Google Meet link, which also goes in the client email; (b) free/busy from that calendar removes conflicting slots from `/book`; (c) cancel/reschedule updates or deletes the event.

**US-12.1** — As an admin, I want bookings to appear on my Google Calendar and my busy times to block slots, so that I never double-book across systems.
```
Given Google Calendar is connected
When a client books Tuesday 10:00 Pacific
Then an event with a Google Meet link is created on the firm calendar and the client email contains that Meet link
```
```
Given my Google Calendar has a busy event Wednesday 13:00–15:00 Pacific
When a visitor views Wednesday on /book
Then the 1 PM and 2 PM slots are not offered
```
```
Given the Google API is unreachable
When a visitor loads availability
Then slots are computed from DB rules only, the booking still succeeds, and the admin sees a "Calendar sync error" banner
```

---

## Key User Flows

**Flow A — Service page → booking (primary).** Home (SCR-1) → service card → Service detail (SCR-3) → "Book a consultation about X" → Book (SCR-10) with service preselected → pick date → pick slot → details → submit → Confirmation (SCR-11) → confirmation email. *Branches:* slot taken (409 → refresh, keep inputs); booking limit (422 → manage link); validation errors inline; spam-check failure → retry prompt.

**Flow B — Contact inquiry.** Any page → Contact (SCR-9) → submit → success state → firm email → admin marks Responded in Inquiries (SCR-14 inquiries tab).

**Flow C — Client reschedule.** Confirmation/reminder email → Manage (SCR-12) → Reschedule → pick new slot → confirm → updated email. *Branches:* inside cutoff → contact-us message; slot taken → 409.

**Flow D — Admin weekly routine.** Sign-in (SCR-13) → Bookings (SCR-14) review upcoming → Availability (SCR-15) add blackout for vacation → confirm warning list of affected bookings → cancel affected ones manually if needed.
