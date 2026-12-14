import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

export const E2E = {
  port: 3100,
  databaseUrl: process.env.E2E_DATABASE_URL ?? "postgresql://postgres@localhost:54329/gapfin_test",
  secret: "e2e-secret-not-for-production-0123456789abcdef",
  cronSecret: "e2e-cron-secret",
  outbox: ".outbox-e2e",
  admin: "owner@example.com",
  password: "e2e-owner-password-123",
};

// Shared with the step definitions (same process).
process.env.E2E_DATABASE_URL = E2E.databaseUrl;
process.env.MANAGE_TOKEN_SECRET = E2E.secret;

const testDir = defineBddConfig({
  features: "tests/*.feature",
  steps: ["tests/steps/*.ts"],
  tags: "not @phase2",
  outputDir: ".features-gen",
});

const serverEnv = {
  DATABASE_URL: E2E.databaseUrl,
  DIRECT_URL: E2E.databaseUrl,
  BETTER_AUTH_SECRET: E2E.secret,
  MANAGE_TOKEN_SECRET: E2E.secret,
  BETTER_AUTH_URL: `http://localhost:${E2E.port}`,
  NEXT_PUBLIC_SITE_URL: `http://localhost:${E2E.port}`,
  ADMIN_EMAILS: E2E.admin,
  SEED_ADMIN_PASSWORD: E2E.password,
  BOOKING_NOTIFY_EMAILS: E2E.admin,
  MEETING_URL: "https://meet.example.com/gap-e2e",
  RESEND_API_KEY: "",
  EMAIL_TRANSPORT: "capture",
  EMAIL_OUTBOX_DIR: E2E.outbox,
  EMAIL_TEST_HOOKS: "1",
  TURNSTILE_SECRET_KEY: "",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
  // Form-timing tokens normally need to be ≥ 3 s old; scenarios submit faster than that.
  FORM_TOKEN_MIN_MS: "0",
  UPSTASH_REDIS_REST_URL: "",
  UPSTASH_REDIS_REST_TOKEN: "",
  CRON_SECRET: E2E.cronSecret,
  NEXT_DIST_DIR: ".next-e2e",
};

export default defineConfig({
  projects: [
    { name: "acceptance", testDir },
    { name: "a11y", testDir: "tests/a11y" },
  ],
  fullyParallel: false,
  workers: 1, // scenarios share one database
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${E2E.port}`,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: `pnpm prisma migrate deploy && pnpm tsx prisma/seed.ts && pnpm next dev -p ${E2E.port}`,
    url: `http://localhost:${E2E.port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: serverEnv,
  },
});
