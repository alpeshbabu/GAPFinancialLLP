# GAP Financial Website — Technology Stack

**Decision source key:** **User** = chosen explicitly by Alpesh (2026-11-30). **Default** = recommended by Claude; open to change (also listed in PRD assumptions A7/A8).

## 1. Chosen Stack

| Layer | Technology | Version | Why | Source |
|---|---|---|---|---|
| Language | TypeScript | 5.x (strict) | Type safety across UI, API and domain logic | User (Next.js bundle) |
| Framework | Next.js App Router | 16.x (current stable) | SSG marketing pages + API route handlers in one app | **User** |
| UI runtime | React | 19.x | Ships with Next.js | User |
| Styling | Tailwind CSS | 4.3.x | Fast, consistent design tokens | **User** |
| Components | shadcn/ui (Radix primitives) | latest | Accessible primitives, restyled to brand | **User** |
| Content | MDX via `@next/mdx` + `gray-matter` + Zod frontmatter schemas | latest | Copy lives in files; build fails on invalid content | Default |
| Hosting | Vercel | — | Native Next.js hosting, previews, cron, analytics | **User** |
| Database | PostgreSQL on Neon (Vercel Marketplace) | PG 16+ | Serverless Postgres, branching per preview, PITR | Default |
| ORM | Prisma ORM + `@prisma/adapter-neon` | 7.10.x (not 8.0 RC) | Typed queries and migrations; same family as PlastiMed. v7 puts connection URLs in `prisma.config.ts` and needs a driver adapter | Default |
| Admin auth | Better Auth + `magicLink` plugin + Prisma adapter | 1.x | Stable, passwordless magic link; sign-up disabled so only seeded admin emails can sign in (Auth.js v5 is still beta) | Default |
| Email | Resend + React Email | latest | Simple API, good deliverability, JSX templates | Default |
| Calendar files | `ics` npm package | 3.x | Generates RFC 5545 invites | Default |
| Dates/TZ | `date-fns` + `@date-fns/tz` | 4.x / 1.x | Correct IANA TZ + DST math | Default |
| Forms | react-hook-form + `@hookform/resolvers` + Zod | 7.x / 5.x / 4.x | Shared client/server validation | Default |
| Bot protection | Native: honeypot + signed form-timing token + Postgres rate limit (`lib/bot-check.ts`); Cloudflare Turnstile (`@marsidev/react-turnstile`) optional | — | No third-party dependency; Turnstile can be switched on by setting its keys | Default |
| Rate limiting | Upstash Redis + `@upstash/ratelimit` (optional); else the `RateLimitHit` table | latest | Serverless-friendly rate limiting without an extra service | Default |
| Analytics | `@vercel/analytics`, `@vercel/speed-insights` | latest | Cookieless, no consent banner needed | Default |
| Unit tests | Vitest | 5.x | Fast TS tests for slot engine and validators | Default |
| E2E / acceptance | Playwright + `playwright-bdd` | 1.65.x / 9.x | Runs `tests/*.feature` Gherkin directly | Default |
| Lint/format | ESLint (next config) + Prettier | latest | Consistency | Default |
| Package manager | pnpm | 9.x+ | Fast, strict | Default |
| Google Calendar (Phase 2) | `googleapis` | latest | Events, Meet links, free/busy | Default |

## 2. Project Structure

```
gap-financial-web/
├── app/
│   ├── (marketing)/              # SSG: page.tsx (home), services/, industries/, about/, insights/, contact/, privacy/, terms/, disclaimer/, accessibility/
│   ├── book/                     # page.tsx, confirmed/page.tsx, manage/[token]/page.tsx
│   ├── admin/                    # sign-in/, bookings/, availability/, inquiries/, layout.tsx (auth shell)
│   ├── api/                      # availability/, bookings/, inquiries/, admin/**, cron/reminders/, auth/[...all]/ (Better Auth handler)
│   ├── layout.tsx  not-found.tsx  sitemap.ts  robots.ts  opengraph-image.tsx
├── components/
│   ├── ui/                       # shadcn primitives
│   ├── marketing/                # Hero, ServiceCard, FAQ, CTABand, StatStrip…
│   ├── booking/                  # MonthCalendar, SlotList, SlotButton, TimezoneSelect, BookingForm
│   └── admin/
├── content/
│   ├── services/*.mdx  industries/*.mdx  insights/*.mdx
│   ├── about.ts  site.ts         # nav, footer, firm info, licensing statement
│   └── schemas.ts                # Zod frontmatter schemas
├── emails/                       # React Email templates
├── lib/
│   ├── booking/                  # slots.ts (pure), rules.ts, tz.ts, tokens.ts, service.ts (DB orchestration)
│   ├── db.ts  auth.ts  email.ts  ics.ts  bot-check.ts  form-token.ts  turnstile.ts  rate-limit.ts  analytics.ts  validation/
├── prisma/schema.prisma  prisma/seed.ts  prisma.config.ts   # v7 config: schema path, migrations, DIRECT_URL
├── tests/                        # *.feature (from requirements) + steps/ + unit/
├── middleware.ts  next.config.ts  vercel.json  .env.example
└── docs/requirements/            # this requirements package
```

## 3. Environment Variables (`.env.example`)

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `DIRECT_URL` | Neon direct connection (migrations) |
| `BETTER_AUTH_SECRET` | Better Auth signing secret |
| `BETTER_AUTH_URL` | Canonical site URL for auth callbacks |
| `ADMIN_EMAILS` | Comma-separated admin emails; seeded as User rows by `prisma db seed` (the only accounts that can sign in) |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | e.g. `GAP Financial <hello@yourdomain.com>` |
| `BOOKING_NOTIFY_EMAILS` | Comma-separated firm recipients for booking/inquiry alerts |
| `MEETING_URL` | Default video meeting link (R1) |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata/sitemap |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Optional. Turnstile keys; empty = native spam checks only |
| `FORM_TOKEN_MIN_MS` | Optional. Minimum age of a form-timing token (default 3000; e2e uses 0) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Optional. Rate limiting; empty = `RateLimitHit` table |
| `CRON_SECRET` | Bearer token for `/api/cron/*` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `TOKEN_ENCRYPTION_KEY` | Phase 2 Google Calendar |

## 4. Setup / Run / Test Commands

```bash
pnpm install
cp .env.example .env.local            # fill values (Turnstile keys optional)
pnpm prisma migrate dev               # create schema
pnpm prisma db seed                   # BookingSettings + default Mon–Fri 9–12,13–17 PT rules
pnpm dev                              # http://localhost:3000
pnpm lint && pnpm typecheck           # eslint + tsc --noEmit
pnpm test                             # vitest unit tests
pnpm test:e2e                         # playwright-bdd: bddgen && playwright test (runs tests/*.feature)
pnpm build                            # production build (validates all MDX frontmatter)
```

`package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test` (vitest run), `test:e2e` (`bddgen && playwright test`), `db:seed`.

## 5. Constraints & Compatibility

- Node.js 20 LTS or 22 LTS (Vercel default).
- All route handlers using Prisma run on the **Node runtime** (not Edge).
- Prisma 7: the client is generated to `lib/generated/prisma` (import from there, not `@prisma/client`); `lib/db.ts` builds a singleton `new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) })`.
- Vercel Cron: hourly schedule needs a Pro plan for sub-daily crons. On Hobby, run a daily cron that reminds every un-reminded booking starting in the next 36 h, or upgrade (see risk R-12).
- E2E tests run against a dedicated Neon branch / local Postgres, with Resend in test mode (or an email-capture mock) and `FORM_TOKEN_MIN_MS=0` so scenarios can submit forms immediately.
- California-specific compliance (CBA advertising, CCPA) constrains content, not technology.
