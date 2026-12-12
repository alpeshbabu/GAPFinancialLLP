import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { clientScope, type Role } from "@/lib/permissions";

type Who = { userId: string; role: Role };

export async function listClients(who: Who, { q, status }: { q?: string; status?: "PROSPECT" | "ACTIVE" | "INACTIVE" }) {
  const where: Prisma.ClientWhereInput = { ...clientScope(who) };
  if (status) where.status = status;
  if (q)
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { company: { contains: q, mode: "insensitive" } },
    ];
  return prisma.client.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 500,
    include: { assignedTo: { select: { id: true, name: true } }, _count: { select: { activities: true } } },
  });
}

/** Client with its timeline: logged activities plus bookings and inquiries matched by email. */
export async function getClientDetail(id: string) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true } },
      activities: { orderBy: { occurredAt: "desc" }, take: 200, include: { author: { select: { name: true } } } },
    },
  });
  if (!client) return null;
  const [bookings, inquiries] = await Promise.all([
    prisma.booking.findMany({ where: { email: client.email }, orderBy: { slotStart: "desc" }, take: 100 }),
    prisma.inquiry.findMany({ where: { email: client.email }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return { client, bookings, inquiries };
}

/** email → client id, for linking bookings/inquiries to existing client records. */
export async function clientIdsByEmail(emails: string[]): Promise<Record<string, string>> {
  if (emails.length === 0) return {};
  const rows = await prisma.client.findMany({ where: { email: { in: [...new Set(emails)] } }, select: { id: true, email: true } });
  return Object.fromEntries(rows.map((r) => [r.email, r.id]));
}

export async function teamMembers() {
  return prisma.user.findMany({
    where: { active: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true },
  });
}
