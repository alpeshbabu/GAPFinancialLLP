import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaNeon } from "@prisma/adapter-neon";
import { setUserPassword } from "../lib/passwords";
import { PrismaClient } from "../lib/generated/prisma/client";

loadEnv({ path: ".env.local" });

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!;
const prisma = new PrismaClient({
  adapter: /neon\.tech/.test(url) ? new PrismaNeon({ connectionString: url }) : new PrismaPg({ connectionString: url }),
});

// A3: Mon–Fri 09:00–12:00 and 13:00–17:00 Pacific.
const DEFAULT_WINDOWS = [
  { startMinute: 540, endMinute: 720 },
  { startMinute: 780, endMinute: 1020 },
];

async function main() {
  await prisma.bookingSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, meetingUrl: process.env.MEETING_URL || null },
  });

  if ((await prisma.availabilityRule.count()) === 0) {
    await prisma.availabilityRule.createMany({
      data: [1, 2, 3, 4, 5].flatMap((weekday) => DEFAULT_WINDOWS.map((w) => ({ weekday, ...w, active: true }))),
    });
  }

  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  // Optional: SEED_ADMIN_PASSWORD gives seeded owners a password if they don't have one yet (dev/test only).
  const seedPassword = process.env.NODE_ENV === "production" ? undefined : process.env.SEED_ADMIN_PASSWORD;
  for (const email of admins) {
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: email.split("@")[0], emailVerified: true, role: "ADMIN" },
    });
    if (seedPassword && !(await prisma.account.findFirst({ where: { userId: user.id, providerId: "credential" } }))) {
      await setUserPassword(prisma, user.id, seedPassword);
    }
  }
  console.log(`Seeded settings, availability rules and ${admins.length} admin user(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
