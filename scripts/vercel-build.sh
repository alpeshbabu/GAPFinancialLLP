#!/usr/bin/env bash
# Vercel build: on production deploys, apply pending migrations and the idempotent seed
# (settings, default availability if none exist, ADMIN_EMAILS owners) before building.
# Preview deploys share the production database, so they never migrate or seed.
set -euo pipefail

# The client is git-ignored and normally built by `postinstall`; with a restored build cache
# pnpm may skip that hook, so generate it explicitly before anything imports it.
pnpm prisma generate

if [ "${VERCEL_ENV:-}" = "production" ]; then
  pnpm prisma migrate deploy
  pnpm prisma db seed
fi

pnpm next build
