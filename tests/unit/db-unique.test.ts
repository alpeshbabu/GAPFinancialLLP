/**
 * T-2 / NFR-3: the database itself rejects a second CONFIRMED booking for one slot (P2002).
 * Runs against TEST_DATABASE_URL (or the e2e database); skipped when no database is reachable.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@localhost:54329/gapfin_test";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
let reachable = false;

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await prisma.booking.deleteMany({ where: { email: { endsWith: "@unique.test" } } });
    reachable = true;
  } catch {
    reachable = false;
  }
});

afterAll(async () => {
  if (reachable) await prisma.booking.deleteMany({ where: { email: { endsWith: "@unique.test" } } });
  await prisma.$disconnect();
});

const row = (n: number, key: string | null) => ({
  slotStart: new Date("2030-01-07T17:00:00.000Z"),
  slotEnd: new Date("2030-01-07T18:00:00.000Z"),
  activeSlotKey: key,
  name: `Unique ${n}`,
  email: `u${n}@unique.test`,
  serviceInterest: "PAYROLL" as const,
  clientTimezone: "America/Los_Angeles",
  manageTokenHash: `hash-unique-${n}-${Date.now()}`,
});

describe("Booking.activeSlotKey unique constraint", () => {
  it("throws P2002 for a second active booking on the same slot, but allows cancelled rows", async (ctx) => {
    if (!reachable) ctx.skip();
    const key = "2030-01-07T17:00:00.000Z";
    await prisma.booking.create({ data: row(1, key) });
    await expect(prisma.booking.create({ data: row(2, key) })).rejects.toMatchObject({ code: "P2002" });
    // Cancelled bookings carry a NULL key, so any number can coexist with the active one.
    await prisma.booking.create({ data: { ...row(3, null), status: "CANCELLED" } });
    await prisma.booking.create({ data: { ...row(4, null), status: "CANCELLED" } });
    expect(await prisma.booking.count({ where: { activeSlotKey: key } })).toBe(1);
  });
});
