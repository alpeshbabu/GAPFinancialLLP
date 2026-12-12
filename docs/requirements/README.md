# GAP Financial Website — Requirements

Build-ready requirements for the GAP Financial website: a professional, content-rich site for a California CPA firm (6 services, 7 industries, about, insights) with a **custom 1-hour consultation booking calendar** where booked slots are grayed out and only one client can book each slot, plus a small admin console.

## How to use this package with Claude Code
1. Create an empty repo (e.g. `gap-financial-web/`) and copy this folder into it as `docs/requirements/`.
2. Copy `CLAUDE.md` and `AGENTS.md` to the **repo root**. Update the paths in CLAUDE.md §1 if you put the docs somewhere else.
3. Complete **T-0** in [TASKS.md](TASKS.md) (domain, accounts, approvals).
4. Open the repo in Claude Code and say: *"Read CLAUDE.md, then start T-1."* Review and merge one ticket at a time.

## Specification (read these first)
- [Product Requirements (PRD)](01-prd.md): vision, goals, personas, scope, service catalog, features, assumptions and open questions.
- [Functional Specification](02-functional-spec.md): user stories and Given/When/Then acceptance criteria.
- [Technical & Architecture Spec](03-technical-architecture.md): architecture, data model, booking algorithm, API, auth.
- [UI/UX Specification](04-uiux-spec.md): design direction, navigation, screens, booking calendar states, a11y.
- [Supporting Docs](05-supporting-docs.md): roadmap, risks, glossary.
- [Technology Stack](06-tech-stack.md): chosen stack (user vs default), versions, env vars, commands.

## Build kit
- [TASKS.md](TASKS.md): dependency-ordered backlog (T-0 … T-21).
- [CLAUDE.md](CLAUDE.md) / [AGENTS.md](AGENTS.md): build playbook for AI coding agents.
- [spec/openapi.yaml](spec/openapi.yaml): API contract · [spec/schema.prisma](spec/schema.prisma): database schema (Prisma 7) · [spec/spec.json](spec/spec.json): machine-readable index.
- [tests/](tests/): Gherkin acceptance tests, one file per feature (12).

## Status
Draft v0.1, generated 2026-12-01 for review. The decisions to confirm before building are listed in PRD §8 (assumptions A1–A12, open questions Q1–Q7).
