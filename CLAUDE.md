# CLAUDE.md — GAP Financial Website Build Playbook

You are building the public website for **GAP Financial**, a California CPA firm (LLP) serving small and mid-sized businesses and individuals nationwide, remotely. It is a content-rich marketing site (6 services, 7 industries, about, insights) plus a **custom consultation-booking system**: 1-hour slots, booked slots grayed out and unselectable, at most one booking per slot (enforced in the database), and a small admin console. Status: **greenfield**.

## 1. Sources of truth (read before coding)

All specs live in `docs/requirements/`. When documents disagree, **stop and ask**. Do not resolve contradictions silently.

| Question | Authoritative file |
|---|---|
| What features exist, priorities, scope, assumptions | `01-prd.md` (assumptions A1–A12, open questions Q1–Q7) |
| Exact behavior | `02-functional-spec.md` + `tests/*.feature` |
| Architecture, booking algorithm, auth | `03-technical-architecture.md` |
| Screens, layout, design tokens, a11y | `04-uiux-spec.md` |
| Roadmap, risks | `05-supporting-docs.md` |
| Stack, versions, env vars, commands | `06-tech-stack.md` |
| Database | `spec/schema.prisma` |
| API shapes, status codes, error codes | `spec/openapi.yaml` |
| Structured index of IDs | `spec/spec.json` |
| Build order | `TASKS.md` |

IDs are stable everywhere: `FR-n` features, `US-n.m` stories, `SCR-n` screens, `R-n` risks, `T-n` tasks. Reference them in commit messages and PR titles (e.g. `feat(booking): slot engine [T-9, FR-7]`).

## 2. Stack & conventions

Next.js 16 App Router · React 19 · TypeScript strict · Tailwind 4 + shadcn/ui · MDX content · Neon Postgres + Prisma 7.10 (client generated to `lib/generated/prisma`, Neon driver adapter) · Better Auth magic link (admin only) · Resend + React Email · native spam checks (Turnstile optional) · rate limit (Upstash or Postgres) · Vercel (hosting, cron, analytics) · Vitest · Playwright + playwright-bdd. Details: `06-tech-stack.md`.

**Conventions**
- Server Components by default. Add `"use client"` only for interactive pieces (nav menu, booking calendar/forms, admin tables).
- Marketing pages are **static** (SSG). The only DB reads allowed in marketing pages are `getSiteSettings()` (lib/site-settings.ts) and `listInsights()`/`findInsight()` (lib/insights.ts): both fall back to file content if the DB is unreachable, and admin saves call `revalidateSite()` to regenerate the static pages. Nothing else.
- Admin portal: roles are `ADMIN` (owner) and `STAFF` (lib/permissions.ts). Client documents and client messaging live in the firm's external portal service; client records hold contact details, status and internal notes only.
- **All copy lives in `content/`** (MDX or TS). Components never hard-code marketing text.
- One Zod schema per input, in `lib/validation/`, shared by the form and the route handler.
- Route handlers return errors as `{ error: { code, message, fields? } }` using the codes in `openapi.yaml`.
- Booking logic: `lib/booking/slots.ts` is **pure** (inject `now`, no I/O, no `new Date()` inside). DB orchestration goes in `lib/booking/service.ts`.
- Time: store UTC; firm TZ comes from `BookingSettings.timezone`; use `@date-fns/tz` `TZDate`. Never rely on the server's local zone.
- Files: kebab-case; components PascalCase; no default exports except Next.js special files.
- Styling: use design tokens (CSS variables) from 04 §1. No raw hex in components except the tokens file.

## 3. Non-negotiables

1. **One active booking per slot** comes from the UNIQUE `Booking.activeSlotKey`, set while PENDING (client request) or CONFIRMED and cleared on decline/cancel. P2002 → `409 SLOT_TAKEN`. Never replace this with a read-then-write check.
2. **Booked slots** are returned as `state: "booked"` with **no booker data**, and render gray (`#E5E7EB` fill / `#4B5563` text), struck-through, labelled "Booked", `aria-disabled`, not selectable by mouse or keyboard.
3. Re-validate the slot server-side at submit (availability, blackout, notice, horizon, per-email limit).
4. **Never auto-cancel** bookings when availability or blackouts change. Return `affectedBookings` instead.
5. **No sensitive data collection:** no file uploads, no SSN/TIN/account fields. Show the "don't include sensitive info" notice on every form.
6. **Regulated claims:** render credentials/results only when `approved: true`. Never write guarantees ("we'll cut your taxes by X%"). Use "CPA" only for the licensed principal. New Entity Setup must state that legal documents are prepared by or with an attorney; Financial Statements must state that no attest/audit work is offered.
7. Secrets only through env vars. Never log PII; log booking ids only.
8. Accessibility WCAG 2.2 AA. Run axe on every new page.

## 4. Build, run, test

```bash
pnpm install
cp .env.example .env.local
pnpm prisma migrate dev && pnpm prisma db seed
pnpm dev
pnpm lint && pnpm typecheck
pnpm test            # vitest (unit: slot engine, validators, ics)
pnpm test:e2e        # bddgen && playwright test (tests/*.feature)
pnpm build
```

**Definition of done for a ticket**
- The ticket's Gherkin scenarios pass (`pnpm test:e2e --grep @FR-n` or the named scenarios).
- Endpoints match `spec/openapi.yaml` (paths, status codes, error codes, shapes).
- New logic has unit tests. `lint`, `typecheck`, `test` are clean.
- The schema changed only through a Prisma migration, and `spec/schema.prisma` was updated to match (flag it in the PR).
- No new a11y violations. Lighthouse budgets are not regressed on touched pages.

## 5. Working agreements

- Work `TASKS.md` **top to bottom**, one ticket per branch/PR, scoped to that ticket.
- Write or enable the scenario steps **before** the implementation (test-first against the `.feature` files).
- If a requirement is ambiguous or conflicts with another doc, **ask**. The PRD assumptions list (A1–A12) marks what is already uncertain. Don't invent new behavior.
- Don't add dependencies outside `06-tech-stack.md` without saying why in the PR.
- Content drafts you write (service/industry/insight/legal copy) must be **specific and accurate**, carry `reviewed: false` (`draft: true` for insights), and wait for the principal's approval. Use the PRD §6 service catalog as the content scope.
- Before any destructive operation (dropping tables, deleting content, force-pushing, changing production env), show the plan and wait for explicit "proceed".
- After each ticket, report: what changed, the test results, and any open questions.
