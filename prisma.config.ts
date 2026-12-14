import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

// Load .env.local too (Next.js convention) — values already set win.
loadEnv({ path: ".env.local" });

// `pnpm neon:*` scripts set DB_TARGET=neon to point Prisma at the Neon database instead.
// Nothing falls back to .env.local here, so a neon:* command can never touch the local database
// or seed local placeholder admins.
if (process.env.DB_TARGET === "neon") {
  const neon = loadEnv({ path: ".env.neon", override: true }).parsed ?? {};
  const direct = neon.DIRECT_URL || neon.DATABASE_URL_UNPOOLED;
  if (!neon.DATABASE_URL || !direct) {
    throw new Error(".env.neon needs DATABASE_URL and DATABASE_URL_UNPOOLED (or DIRECT_URL).");
  }
  if (/localhost|127\.0\.0\.1/.test(direct)) throw new Error(".env.neon points at a local database.");
  process.env.DIRECT_URL = direct;
  process.env.ADMIN_EMAILS = neon.ADMIN_EMAILS ?? "";
  process.env.MEETING_URL = neon.MEETING_URL ?? "";
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations use the direct (non-pooled) connection.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
