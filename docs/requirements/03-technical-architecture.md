# GAP Financial Website — Technical & Architecture Specification

**Stack:** Next.js (App Router, TypeScript) + Tailwind/shadcn on Vercel, Neon Postgres via Prisma, Resend email, Better Auth magic link. [06-tech-stack.md](06-tech-stack.md) is the authoritative stack record.

---

## 1. System Architecture

```mermaid
flowchart LR
  V[Visitor browser] -->|HTML/RSC| NX[Next.js on Vercel]
  A[Admin browser] -->|session cookie| NX
  NX -->|SSG at build| MDX[(content/*.mdx)]
  NX -->|Prisma| DB[(Neon Postgres)]
  NX -->|send| RS[Resend email]
  NX -.optional.-> TS[Cloudflare Turnstile]
  NX -.optional.-> UP[(Upstash Redis)]
  CRON[Vercel Cron hourly] --> NX
  NX -.Phase 2.-> GC[Google Calendar API]
```

| Component | Responsibility | Rendering |
|---|---|---|
| Marketing pages (`app/(marketing)`) | Home, services, industries, about, insights, legal | **SSG** from MDX/TS content; ISR not needed (redeploy on content change) |
| Booking UI (`app/book`) | Calendar, slot selection, details form, confirmation, manage page | Server shell + client component; data from `/api/availability` (dynamic, no-store) |
| Public API (`app/api/*`) | Availability, bookings, manage, inquiries | Route handlers, Node runtime |
| Admin (`app/admin`) | Bookings, availability, blackouts, inquiries | Dynamic, auth-gated server components + route handlers |
| Domain layer (`lib/booking/*`) | Pure slot generation, TZ math, booking rules | Framework-free TS, fully unit tested |
| Email (`emails/*`, `lib/email.ts`) | React Email templates, .ics generation, send + log | Server-only |
| Cron (`app/api/cron/reminders`) | 24 h reminders; email retries | Vercel Cron, hourly, `CRON_SECRET` auth |

**Key design rule:** the slot engine (`lib/booking/slots.ts`) is a **pure function**:
`generateSlots({ rules, blackouts, bookedKeys, busy, settings, now, from, to }) → Slot[]`.
It uses no I/O and no `Date.now()`, so it is deterministic and easy to test across DST edges.

## 2. Data Model

All timestamps are `timestamptz` and stored in UTC. Firm-local times (availability windows) are stored as minutes-from-midnight plus the firm IANA time zone in `BookingSettings`.

### BookingSettings (singleton, id = 1)
| Field | Type | Notes |
|---|---|---|
| id | Int PK | always 1 |
| timezone | String | `America/Los_Angeles` |
| slotMinutes | Int | 60 (fixed in R1; kept configurable) |
| minNoticeHours | Int | 24 |
| horizonDays | Int | 30 |
| maxActivePerEmail | Int | 2 |
| cancelCutoffHours | Int | 12 |
| meetingUrl | String? | fallback video link (else env `MEETING_URL`) |
| updatedAt | DateTime | |

### AvailabilityRule
| Field | Type | Notes |
|---|---|---|
| id | String (cuid) PK | |
| weekday | Int | 0 = Sunday … 6 = Saturday (firm TZ) |
| startMinute | Int | e.g. 540 = 09:00 |
| endMinute | Int | e.g. 720 = 12:00; must be > startMinute; multiple windows per weekday allowed, must not overlap |
| active | Boolean | |
| title | String? | Shown to clients once assigned ("CPA", "Office Manager", "Accountant") |
| notifyBookings | Boolean (default true) | Receives every new consultation request with a personal Confirm / Decline link |

### BlackoutPeriod
| Field | Type | Notes |
|---|---|---|
| id | String PK | |
| startsAt / endsAt | DateTime | UTC, endsAt > startsAt |
| label | String? | "Vacation", "Tax deadline" |
| createdById | String? FK → User | |

### Booking
| Field | Type | Notes |
|---|---|---|
| id | String PK | |
| slotStart / slotEnd | DateTime | UTC, slotEnd = slotStart + 60 min |
| activeSlotKey | String? **UNIQUE** | ISO UTC of slotStart while PENDING or CONFIRMED; NULL otherwise → enforces 1 active booking/slot |
| status | enum BookingStatus | PENDING · CONFIRMED · DECLINED · CANCELLED · COMPLETED · NO_SHOW (new bookings start PENDING; `confirmedAt`/`declinedAt`/`declineReason` record the firm's decision) |
| assignedToId | String? → User | The team member who confirmed (set on confirm, SetNull if the user is deleted); receives the calendar invitation and is named to the client |
| name, email | String | email stored lower-cased |
| phone, company | String? | |
| serviceInterest | enum ServiceSlug | 6 services + OTHER |
| revenueBand | enum? | UNDER_500K · FROM_500K_TO_2M · FROM_2M_TO_10M · FROM_10M_TO_50M · OVER_50M |
| entityType | enum? | SOLE_PROP · LLC · S_CORP · C_CORP · PARTNERSHIP · NONPROFIT · NOT_FORMED · INDIVIDUAL |
| message | String? | ≤ 1000 |
| clientTimezone | String | IANA |
| manageTokenHash | String UNIQUE | SHA-256 of a 32-byte random token |
| emailStatus | enum EmailStatus | PENDING · SENT · FAILED |
| reminderSentAt | DateTime? | |
| cancelledAt | DateTime? | |
| cancelledBy | enum? | CLIENT · ADMIN |
| cancelReason | String? | |
| rescheduledFromId | String? | self-reference for audit |
| googleEventId | String? | Phase 2 |
| createdAt / updatedAt | DateTime | |
Indexes: `(slotStart)`, `(email, status)`, `(status, slotStart)`.

### Inquiry
id, name, email, phone?, company?, serviceInterest, message, status (NEW · RESPONDED · ARCHIVED), ipHash, userAgent?, emailStatus, createdAt.

### User / Session / Account / Verification
Better Auth core tables (Prisma adapter). `User.role` = ADMIN. Admin users are **pre-seeded** from `ADMIN_EMAILS`; sign-up is disabled (`magicLink({ disableSignUp: true })`), so unknown emails never get a link.

### CalendarConnection (Phase 2, FR-12)
id, userId FK, provider ("google"), calendarId, accessToken (encrypted), refreshToken (encrypted), expiresAt, lastSyncError?, createdAt.

**Relationships:** User 1–N BlackoutPeriod (creator); User 1–1 CalendarConnection; Booking 0–1 Booking (rescheduledFrom). The other entities stand alone.

**Content entities (files, not DB):** Service (`content/services/*.mdx`), Industry (`content/industries/*.mdx`), Insight (`content/insights/*.mdx`), About (`content/about.ts`). Frontmatter is validated with Zod at build time; an invalid file fails the build.

## 3. API Design

Full contract: [spec/openapi.yaml](spec/openapi.yaml). Every handler validates input with Zod and returns errors as `{ error: { code, message, fields? } }`.

| Method | Path | Purpose | Auth | Feature |
|---|---|---|---|---|
| GET | `/api/availability?from=YYYY-MM-DD&to=YYYY-MM-DD` | Slots with state `available`/`booked` (≤31 days) | public | FR-7 |
| GET | `/api/form-token?scope=booking\|inquiry` | Signed form-timing token for the spam check | public | FR-6, FR-7 |
| POST | `/api/bookings` | Create booking (`formToken` required; Turnstile optional) → 201 / 409 SLOT_TAKEN / 422 | public | FR-7 |
| GET | `/api/bookings/manage/{token}` | Booking summary for client | token | FR-10 |
| POST | `/api/bookings/manage/{token}/cancel` | Client cancel | token | FR-10 |
| POST | `/api/bookings/manage/{token}/reschedule` | Move to new slot | token | FR-10 |
| GET | `/api/bookings/{id}/ics` | Download .ics (requires `?t=<token>`) | token | FR-8 |
| POST | `/api/inquiries` | Contact form submit | public | FR-6 |
| GET | `/api/admin/bookings?scope=upcoming\|past&status&q` | List bookings | admin | FR-9 |
| PATCH | `/api/admin/bookings/{id}` | `{ action: cancel\|complete\|no_show, reason? }` | admin | FR-9 |
| GET / PUT | `/api/admin/availability` | Read/replace weekly rules + settings | admin | FR-9 |
| GET / POST | `/api/admin/blackouts` | List / create blackout | admin | FR-9 |
| DELETE | `/api/admin/blackouts/{id}` | Remove blackout | admin | FR-9 |
| GET | `/api/admin/inquiries` | List inquiries | admin | FR-9 |
| PATCH | `/api/admin/inquiries/{id}` | Set status | admin | FR-9 |
| GET | `/api/cron/reminders` | Send due reminders, retry failed emails | `Authorization: Bearer CRON_SECRET` | FR-8 |
| GET | `/api/admin/google/connect` · `/api/admin/google/callback` | OAuth connect (Phase 2) | admin | FR-12 |

### Booking creation algorithm (POST /api/bookings)
1. Rate limit (IP, 5/min; Upstash, else the `RateLimitHit` table) → 429. Spam check: honeypot empty, `formToken` valid (signed, ≥ 3 s and ≤ 2 h old), Turnstile only when configured → else 400 CAPTCHA_FAILED.
2. Zod-validate the body; `slotStart` must be an ISO UTC instant.
3. Load settings, rules, blackouts; call `isSlotOffered(slotStart, …, now)` → else 422 SLOT_UNAVAILABLE.
4. Count active (PENDING/CONFIRMED) future bookings for the email → ≥ max → 422 BOOKING_LIMIT.
5. Generate the token; `prisma.booking.create({ activeSlotKey: slotStart.toISOString(), status: PENDING, … })`. On P2002 for `activeSlotKey` → 409 SLOT_TAKEN.
6. A team member confirms (`status: CONFIRMED, confirmedAt, assignedToId`) or declines (`status: DECLINED, activeSlotKey: NULL`) via `PATCH /api/admin/bookings/{id}` (owner/staff session; `assignedToId` defaults to themselves) or `POST /api/bookings/{id}/decision` with the HMAC review token from their own alert email (`decisionTokenFor(id, userId)` = HMAC(secret, "decide:id:userId"), verified by recomputation, never stored; the member must still be active). Both are `updateMany where status = PENDING`, so whoever acts first wins and a second decision is a 422 INVALID_STATE naming who took it. The invitation (`METHOD:REQUEST`) goes to the assignee only; the other notified members get a "taken" notice.
6. Respond 201 `{ id, slotStart, slotEnd, manageUrl, icsUrl }`, then send emails via `after()` (Next.js post-response work) and record emailStatus.

Cancel = `UPDATE status=CANCELLED, activeSlotKey=NULL`. Reschedule = one interactive transaction: set the old booking's `activeSlotKey=NULL`, then update `slotStart/slotEnd/activeSlotKey` to the new slot. A P2002 rolls back the whole transaction → 409, original unchanged.

## 4. Authentication & Authorization

- **Admin:** Better Auth with the `magicLink` plugin (links sent through Resend, valid 15 minutes), database sessions (7-day expiry), sign-up disabled. Only users seeded from `ADMIN_EMAILS` exist; for any other email the request is accepted silently and nothing is sent. Session cookie: `httpOnly`, `secure`, `sameSite=lax`.
- **Client:** no account. Possession of the manage token authorizes view/cancel/reschedule of that single booking.
- `middleware.ts` protects `/admin/**` (except `/admin/sign-in`) and `/api/admin/**`.

| Capability | Visitor | Client (token) | Admin |
|---|---|---|---|
| View marketing pages / availability | ✓ | ✓ | ✓ |
| Create booking / inquiry | ✓ | ✓ | ✓ |
| View/cancel/reschedule own booking | — | ✓ (before cutoff) | — |
| List/cancel/complete any booking | — | — | ✓ |
| Edit availability, settings, blackouts | — | — | ✓ |
| View/update inquiries | — | — | ✓ |
| Connect Google Calendar | — | — | ✓ (Phase 2) |

## 5. Integrations

| Service | Use | Integration point |
|---|---|---|
| Resend | Transactional email + admin magic links | `lib/email.ts`, `emails/*.tsx`; verified domain with SPF/DKIM/DMARC |
| Cloudflare Turnstile (optional) | Extra bot protection when `TURNSTILE_SECRET_KEY` is set | Client widget; server verify in `lib/turnstile.ts`. Default spam checks are native: `lib/bot-check.ts` + `lib/form-token.ts` |
| Upstash Redis (optional) | Rate limiting (`@upstash/ratelimit`) | `lib/rate-limit.ts`; without Upstash, a sliding window in the `RateLimitHit` table (hashed IPs); allow-with-log if the store is down |
| Neon Postgres | Primary DB (Vercel Marketplace) | `DATABASE_URL` (pooled), `DIRECT_URL` (migrations) |
| Vercel Analytics / Speed Insights | Cookieless analytics + custom events | `@vercel/analytics` `track()` |
| Vercel Cron | Hourly reminders | `vercel.json` crons → `/api/cron/reminders` |
| Google Calendar (Phase 2) | Event creation, Meet links, free/busy | `lib/google-calendar.ts` |

## 6. Non-Functional / Infrastructure

- **Environments:** `development` (local, Neon branch), `preview` (per-PR Vercel deploy with its own Neon branch), `production`.
- **Performance:** marketing pages are static; `next/font` (self-hosted); `next/image` with AVIF/WebP; no client JS on content pages beyond nav and analytics; the booking calendar is a lazily loaded client component.
- **Security headers** (in `next.config.ts`): CSP allowing self + Turnstile + Vercel Analytics; HSTS 2y preload; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` minimal; frame-ancestors `none`.
- **Input handling:** Zod schemas shared between client forms (react-hook-form resolver) and API; all text is HTML-escaped in emails; no raw SQL.
- **Secrets:** only in Vercel env vars; `.env.example` lists names only.
- **Logging/monitoring:** structured `console` logs (Vercel log drains); booking/email errors are logged with booking id and **no PII beyond id**; optional Sentry (Phase 2).
- **Backups:** Neon point-in-time restore (7 days on the free tier; upgrade for longer).
- **Data retention:** inquiries and cancelled/completed bookings older than 24 months are purged by a monthly cron (Phase 2; documented in the privacy policy).
- **Time zone library:** `date-fns` v4 + `@date-fns/tz` (`TZDate`). Never use the server's local time.
