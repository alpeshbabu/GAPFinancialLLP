/**
 * Set an admin user's password from the terminal (first owner, or locked out without email).
 *   pnpm admin:set-password owner@example.com            → generates a passphrase and prints it once
 *   ADMIN_NEW_PASSWORD='…' pnpm admin:set-password <email> → uses the given password
 * Signs the user out everywhere.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { generatePassphrase, setUserPassword } from "../lib/passwords";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: pnpm admin:set-password <email>");
  process.exit(1);
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }) });

const user = await db.user.findUnique({ where: { email } });
if (!user) {
  console.error(`No team member with email ${email}. Add them on the Team page or to ADMIN_EMAILS and run the seed.`);
  process.exit(1);
}
const password = process.env.ADMIN_NEW_PASSWORD || generatePassphrase();
await setUserPassword(db, user.id, password);
await db.session.deleteMany({ where: { userId: user.id } });
console.log(`Password set for ${email}${process.env.ADMIN_NEW_PASSWORD ? "." : `:\n\n    ${password}\n\nShown once. Change it under My account after signing in.`}`);
await db.$disconnect();
