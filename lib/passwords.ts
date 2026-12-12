import { hashPassword } from "better-auth/crypto";
import { randomInt } from "node:crypto";
import type { PrismaClient } from "@/lib/generated/prisma/client";

/** Set (or replace) a user's password outside the web flow: seed, CLI, tests. Same hash as Better Auth. */
export async function setUserPassword(db: PrismaClient, userId: string, password: string) {
  if (password.length < 12 || password.length > 128) throw new Error("Password must be 12–128 characters.");
  const hash = await hashPassword(password);
  const existing = await db.account.findFirst({ where: { userId, providerId: "credential" }, select: { id: true } });
  if (existing) await db.account.update({ where: { id: existing.id }, data: { password: hash } });
  else await db.account.create({ data: { userId, providerId: "credential", accountId: userId, password: hash } });
}

const WORDS =
  "amber anchor apple arrow atlas basil beacon birch bison cedar cobalt comet copper coral crane delta ember falcon fern fjord flint garnet glacier harbor hazel heron indigo iris jasper juniper kestrel lagoon lantern laurel lemon linen lotus maple marble meadow mesa nectar nickel oasis olive onyx orchid otter pebble pepper pine plume prairie quartz quill raven reef ridge river saffron sage sequoia sierra slate sparrow spruce summit thistle thunder tide timber topaz tulip valley velvet violet walnut willow zephyr".split(" ");

/** Random 4-word passphrase plus digits, e.g. "cedar-orchid-flint-meadow-47". */
export function generatePassphrase(): string {
  const words = Array.from({ length: 4 }, () => WORDS[randomInt(WORDS.length)]);
  return `${words.join("-")}-${randomInt(10, 100)}`;
}
