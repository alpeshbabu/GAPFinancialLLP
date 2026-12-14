# GAP Financial — website

Marketing site (6 services, 7 industries, about, insights, contact, legal) plus a custom 1-hour
consultation-booking system with an admin console. Built from the spec in
[`docs/requirements/`](docs/requirements/README.md); the agent playbook is [`CLAUDE.md`](CLAUDE.md).

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · MDX content · Prisma 7 + Postgres (Neon in prod) ·
Better Auth magic link · Resend + React Email · native spam checks (honeypot, form-timing token; Turnstile optional) · rate limiting (Upstash or Postgres) · Vitest · Playwright + playwright-bdd.

## Run locally
```bash
pnpm install
cp .env.example .env.local        # DATABASE_URL/DIRECT_URL=postgresql://postgres@localhost:54329/gapfin
pnpm db:init                      # first time only: local Postgres on :54329 (needs Homebrew postgresql@17)
pnpm prisma migrate dev           # create schema
pnpm db:seed                      # settings, Mon–Fri 9–12 & 13–17 PT, admins from ADMIN_EMAILS
pnpm dev                          # http://localhost:3000
```
Local database (`scripts/db.sh`): data lives in `~/.local/share/gap-financial/pgdata`, outside the project.
It listens on localhost only with no password; it's for development, never production.
After a reboot run `pnpm db:start`. Also: `pnpm db:stop`, `db:status`, `db:psql`, `db:backup` (saves to `~/.local/share/gap-financial/backups/`).

Local fallbacks (no third-party accounts needed):
- **Email:** with `RESEND_API_KEY` empty, every email (incl. password setup/reset links) is written to `.outbox/*.json`.
- **Admin sign-in:** email + password at `/admin/sign-in`. Give an owner a first password with
  `pnpm admin:set-password owner@example.com` (prints a generated passphrase once). New team members are added on
  the Team page and get an email to set their own password; "Forgot your password?" sends a 1-hour reset link.
- **Spam checks:** every booking/contact submission must carry a signed form-timing token from `GET /api/form-token` that is at least 3 s and at most 2 h old (`FORM_TOKEN_MIN_MS` overrides the minimum; e2e sets it to 0), plus an empty honeypot. Turnstile is optional: with `TURNSTILE_SECRET_KEY` empty it is skipped everywhere.
- **Rate limiting:** without Upstash vars, a sliding window in the `RateLimitHit` table (5/min per IP, IPs stored hashed).

## Test
```bash
pnpm lint && pnpm typecheck
pnpm test        # Vitest: slot engine (100% coverage), validators, ICS, content, DB unique constraint
pnpm test:e2e    # bddgen + Playwright: tests/*.feature (acceptance) + axe WCAG 2.2 AA scan of all public routes
```
E2E starts its own dev server on :3100 against `E2E_DATABASE_URL` (default `postgresql://postgres@localhost:54329/gapfin_test`).

## Key design points
- **One booking per slot** is enforced by the UNIQUE `Booking.activeSlotKey` (P2002 → 409 `SLOT_TAKEN`), proven by a 5-way concurrent e2e test.
- **Approval flow:** a submitted booking is a `PENDING` request that holds its slot. Every active team member with booking alerts on (Admin → Team, "Booking requests") gets the request with their own Confirm / Decline link (token-gated `/book/review/{id}?u=…&t=…` page, `POST /api/bookings/{id}/decision`); the admin Requests tab works too, with a "who takes it" picker. Whoever confirms first is assigned the consultation: the client's confirmation (+ .ics) names them, a `METHOD:REQUEST` invitation goes to their calendar, and the other members get a "taken" notice. Declining releases the slot and asks the client to pick another time. Nothing is decided automatically. `BOOKING_NOTIFY_EMAILS` is only a fallback when nobody on the team is opted in.
- `lib/booking/slots.ts` is a pure slot engine (injected clock), tested across DST and US time zones.
- Manage-booking tokens are HMAC-SHA256(secret, bookingId), stored only as SHA-256 hashes; this lets reminder emails re-derive the link.
- Marketing pages are static (SSG); copy lives in `content/` (MDX + TS) and is validated by Zod at build time.
- Next 16 renamed `middleware.ts` → `proxy.ts`; the admin gate lives there, and every admin page/handler re-checks the session.

## Deploy (Vercel)
Set all variables from `.env.example`, run `prisma migrate deploy`, then `pnpm db:seed`. `vercel.json` schedules
`/api/cron/reminders` hourly (Pro plan). On Hobby, change it to daily and set `REMINDER_WINDOW_HOURS=36` (risk R-12).
