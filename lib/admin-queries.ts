import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

export type BookingScope = "upcoming" | "past" | "cancelled";

export async function listAdminBookings(
  { scope, status, q }: { scope: BookingScope; status?: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"; q?: string },
  now: Date,
) {
  const where: Prisma.BookingWhereInput = {};
  if (scope === "upcoming") Object.assign(where, { status: "CONFIRMED", slotStart: { gte: now } });
  if (scope === "past") Object.assign(where, { status: { not: "CANCELLED" }, slotStart: { lt: now } });
  if (scope === "cancelled") Object.assign(where, { status: "CANCELLED" });
  if (status) where.status = status;
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }];
  return prisma.booking.findMany({
    where,
    orderBy: { slotStart: scope === "upcoming" ? "asc" : "desc" },
    take: 200,
  });
}

export async function newInquiryCount() {
  return prisma.inquiry.count({ where: { status: "NEW" } });
}
