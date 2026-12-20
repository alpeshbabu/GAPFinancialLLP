# GAP Financial Website — UI/UX Specification

## 1. Design Principles

**Direction:** ultra-modern, warm advisory. It should feel like a premium private advisory firm, not a tax-prep storefront. Calm, confident, precise.

- **Palette (proposal):** Ink navy `#0F1E33` (primary text/surfaces), Ledger green `#1F5F4A` (primary accent, CTAs), Warm sand `#F5EFE6` (section backgrounds), Brass `#B08A4E` (decorative rules and icons only; use deep brass `#7A5C2E` when brass is used for text or numerals), Slate `#5B6675` (secondary text), White. Booked-slot gray: `#E5E7EB` fill / `#4B5563` text. All text pairs ≥ 4.5:1 contrast.
- **Type:** primary typeface *Outfit* for titles, headers and menus; secondary typeface *Raleway* for paragraphs and body copy. Tabular numerals for all figures and times.
- **Layout:** 12-col grid, max content width 1200px, generous whitespace (section padding 96px desktop / 64px mobile), 8px spacing scale, 12px radius cards, hairline brass dividers.
- **Motion:** subtle. 150–250 ms fades/translate on scroll reveal and hover; respects `prefers-reduced-motion`.
- **Imagery:** restrained. Abstract ledger/grid line illustrations, a principal portrait, no generic stock "handshake" photos.
- **Voice:** plain-English, specific, numbers over adjectives ("Books closed by business day 10, every month").
- **Components:** shadcn/ui primitives (Button, Card, Accordion, Dialog/Sheet, Form, Select, Tabs, Table, Badge, Toast/Sonner, Calendar base) restyled to the tokens above.

## 2. Information Architecture / Navigation Map

```
Header: Logo · Services ▾ (6) · Industries ▾ (7) · About · Insights · Contact · [Book a consultation]
/
├── /services ─ /services/{bookkeeping-monthly-close | payroll | financial-statements | fractional-cfo | tax-planning-preparation | new-entity-setup}
├── /industries ─ /industries/{manufacturing | construction | real-estate | retail-ecommerce | healthcare-practices | nonprofit | hospitality}
├── /about
├── /insights ─ /insights/{slug}
├── /contact
├── /book ─ /book/requested ─ /book/manage/{token} ─ /book/review/{id} (firm, token-gated)
├── /privacy · /terms · /disclaimer · /accessibility
└── /admin (noindex) ─ /admin/sign-in · /admin/bookings · /admin/availability · /admin/inquiries
Footer: services list · industries list · company links · contact (email, phone, business address) · legal links · licensing statement
```

## 3. Screen Inventory

| ID | Screen | Route | Purpose | Roles | Features |
|---|---|---|---|---|---|
| SCR-1 | Home | `/` | Value proposition → booking | Visitor | FR-1, FR-2, FR-3, FR-5 |
| SCR-2 | Services hub | `/services` | Overview of 6 services | Visitor | FR-2 |
| SCR-3 | Service detail | `/services/[slug]` | Deep service explanation + CTA | Visitor | FR-2 |
| SCR-4 | Industries hub | `/industries` | Overview of 7 industries | Visitor | FR-3 |
| SCR-5 | Industry detail | `/industries/[slug]` | Industry specifics + CTA | Visitor | FR-3 |
| SCR-6 | About | `/about` | Firm + principal credentials | Visitor | FR-4 |
| SCR-7 | Insights index | `/insights` | Article list + filter | Visitor | FR-5 |
| SCR-8 | Insight article | `/insights/[slug]` | Article + disclaimer + related service | Visitor | FR-5 |
| SCR-9 | Contact | `/contact` | Inquiry form | Visitor | FR-6 |
| SCR-10 | Book a consultation | `/book` | Calendar → slot → details | Visitor | FR-7 |
| SCR-11 | Booking requested | `/book/requested` | Request received; the firm confirms by email | Client | FR-7, FR-8 |
| SCR-12 | Manage booking | `/book/manage/[token]` | Cancel / reschedule | Client | FR-10 |
| SCR-13 | Admin sign-in | `/admin/sign-in` | Magic-link request | Admin | FR-9 |
| SCR-14 | Admin bookings & inquiries | `/admin/bookings`, `/admin/inquiries` | Manage bookings and leads | Admin | FR-9 |
| SCR-15 | Admin availability | `/admin/availability` | Weekly hours, settings, blackouts, (Phase 2) Google connect | Admin | FR-9, FR-12 |
| SCR-16 | Legal pages | `/privacy`, `/terms`, `/disclaimer`, `/accessibility` | Compliance info | Visitor | FR-11 |
| SCR-17 | Not found | any unknown route | Recovery links | Visitor | FR-1 |

## 4. Screen Details

### SCR-1 Home
- **Hero (full-width, sand background):** left 7 cols. Eyebrow "CPA · Controller-level expertise", H1 (≈ "Financial clarity for growing businesses."), subhead (1–2 lines on bookkeeping → CFO-level insight, nationwide), buttons [Book a free consultation] (green) and [Explore services] (outline). Right 5 cols: abstract ledger-line illustration or a stylized "monthly close" card stack (P&L, cash, KPIs) built in SVG/CSS.
- **Credentials strip:** 4 inline stats with brass numerals (e.g. "20+ yrs in finance", "16 yrs controller & division finance", "CPA (California)", "SAP / ERP rollouts"). Only approved items render.
- **Services grid:** 3×2 cards (icon, name, 1-line outcome, arrow link). Hover lifts the card 2px.
- **Why GAP:** 2-col. Left: heading + short paragraph. Right: 4 differentiators with proof ("Close in days, not weeks", "Manufacturing-grade cost accounting", "One advisor from setup to CFO", "Remote, nationwide, secure").
- **Industries strip:** horizontal chips/cards (scroll-snap on mobile).
- **How we work:** 4-step horizontal timeline (vertical on mobile).
- **Latest insights:** 3 cards. Hidden if there are no published articles.
- **CTA band:** navy background, white heading, [Book a free 1-hour consultation].

### SCR-3 Service detail (template, all 6)
Breadcrumb → Hero (H1, outcome sentence, [Book a consultation about {Service}] + "Free · 60 minutes · Video call") → sticky in-page nav on desktop (Who it's for · Included · Process · Deliverables · Tools · FAQ) → sections as in 02 §FR-2 → related services (2–3 cards) → FAQ accordion → CTA band. "What's included" renders as a 2-col checklist grouped by subheading. "How it works" is a numbered stepper with a cadence badge (e.g. "Monthly · by business day 10").

### SCR-6 About
Two-col intro (portrait left, story right) → credentials list with icons → "Career highlights" stat cards (approved only) → approach/values (3) → engagement steps → languages → CTA.

### SCR-9 Contact
Left: form (single column, labels above fields, helper text, privacy note: "Please don't include SSNs, tax IDs or account numbers"). Right: contact card (email, phone, hours, "Serving clients nationwide"), plus a card "Prefer to talk? Book a free consultation →". Success state replaces the form with a confirmation panel and a [Book a consultation] link.

### SCR-10 Book a consultation (most important screen)
- **Header:** H1 "Book a free consultation", line: "60 minutes · Video call · No obligation", progress indicator "1 Choose a time — 2 Your details".
- **Step 1, desktop (≥1024px), 3 regions:**
  - *Left (4 cols):* consultation summary card (with advisor photo and name, duration, format, what to expect) and service-interest chip if preselected.
  - *Center (5 cols):* month calendar. Prev/next month arrows (disabled beyond the horizon). Days with open slots: bold with a green dot. Days with none: muted, not focusable as "available". Today ringed.
  - *Right (3 cols):* "Tuesday, March 10" heading + vertical list of slot buttons (full width, 48px tall). **Available:** white, navy 1px border, time text; hover: green border; selected: green fill, white text, check icon. **Booked:** `#E5E7EB` fill, `#4B5563` text with strikethrough, small "Booked" badge, `cursor: not-allowed`, `aria-disabled="true"`, skipped by click handlers. Under the list: time-zone line "Eastern Time (New York) · Change" opening a searchable select. [Continue] enables once a slot is selected.
- **Step 1, mobile:** calendar on top, slot list below in a 2-col grid; sticky bottom bar with selected time + [Continue].
- **Step 2:** summary bar ("Tue, Mar 10 · 12:00–1:00 PM ET · Change") + form fields (02 §FR-7) + Turnstile widget (only when configured) + [Confirm booking]. The button shows a spinner and is disabled while submitting.
- **States:** loading (skeleton calendar + 6 skeleton slots); empty day ("No times available this day — try another date"); no availability in the whole horizon ("No openings in the next 30 days. Contact us →"); slot-taken error (toast + inline banner, slots refresh, the taken slot turns gray, inputs kept); network error (retry button).

### SCR-11 Booking requested
Clock icon, "Request received", the requested slot in client TZ with Pacific in parentheses, "Gayatri will confirm your consultation shortly…" (the invite and meeting link arrive with the confirmation email), "What to prepare" list tailored to the service, "Need to change or withdraw the request? Use the link in your email."

### SCR-12 Manage booking
Card with booking details + [Reschedule] [Cancel booking]. Reschedule opens the SCR-10 slot picker inline (current slot marked "Your current time"). Cancel opens a confirm dialog with an optional reason. Inside cutoff: buttons hidden, message + firm email. Cancelled bookings show a "Cancelled" badge + [Book a new time].

### SCR-13 Admin sign-in
Centered card: logo, email field, [Send sign-in link], neutral success message.

### SCR-14 Admin bookings & inquiries
Admin shell: left sidebar (Bookings, Availability, Inquiries, Sign out) and a top bar with the user email. Bookings: Tabs [Upcoming | Past | Cancelled], search input, table (Date/time PT, Client, Email, Service, Status badge, email-failure warning icon, actions menu: View · Cancel… · Mark completed · Mark no-show). The row click opens a side Sheet with full details incl. message, revenue band, entity type, client TZ. Inquiries: table (Received, Name, Email, Service, Status, actions) with a "New" badge count in the sidebar.

### SCR-15 Admin availability
Section 1 "Weekly hours": 7 rows (Sun–Sat), each with a toggle and one or more time-range pickers (start–end, 30-min increments; slots are still 60 min), [+ Add window]. Section 2 "Booking rules": numeric inputs for min notice (h), horizon (days), max active bookings per email, cancel cutoff (h), meeting URL. Section 3 "Blackouts": list + [Add blackout] dialog (date range, all-day toggle, label). Section 4 (Phase 2) "Google Calendar": [Connect] / connected account + calendar select + last sync status. A sticky save bar appears on unsaved changes. After saving, a warning dialog lists affected existing bookings.

### SCR-16 Legal pages
Single-column prose (max 72ch), last-updated date, table of contents for long pages.

### SCR-17 Not found
Heading "We couldn't find that page", 3 link cards (Home, Services, Book).

## 5. Key Interaction Flows

1. **Book from service page:** SCR-3 [Book about Payroll] → SCR-10 (service chip "Payroll") → click a bold date → click "11:00 AM" (turns green) → [Continue] → fill details → [Confirm booking] → SCR-11.
2. **Slot taken race:** SCR-10 step 2 [Confirm] → 409 → return to step 1 with banner "That time was just booked", list refreshed (the chosen slot now gray "Booked"), selection cleared, step-2 inputs retained in state → choose a new slot → [Continue] → [Confirm].
3. **Admin blocks vacation:** SCR-13 → SCR-14 → sidebar Availability → SCR-15 [Add blackout] → Apr 13–15, "Vacation" → Save → warning lists 1 affected booking → admin opens it in SCR-14 → Cancel with reason → the client gets an email.

## 6. Responsive & Accessibility Notes

- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Navigation collapses below `lg`. The booking layout goes from 3 columns → stacked below `lg`.
- **Touch targets** ≥ 44×44px; slot buttons 48px.
- **Calendar a11y:** month grid uses `role="grid"` with arrow-key navigation, Home/End, PageUp/PageDown for month; each day has an `aria-label` ("Tuesday, March 10, 5 times available" / "no availability"). Slot list is a `radiogroup`; booked slots are `aria-disabled` radios with the "booked, unavailable" label; a live region announces slot refreshes and errors.
- **Forms:** visible labels, `aria-describedby` for help/errors, focus moves to the first error on submit, error summary at top for screen readers.
- **Contrast:** WCAG AA for all text, including gray booked-slot text (#4B5563 on #E5E7EB ≈ 6.1:1).
- **Focus:** visible 2px green focus ring with offset everywhere; skip-to-content link.
- **Reduced motion:** disable scroll reveals and transitions.
