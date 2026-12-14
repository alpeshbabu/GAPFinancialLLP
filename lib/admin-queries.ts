import "server-only";
import { prisma } from "@/lib/db";
import type { BookingStatus, Prisma } from "@/lib/generated/prisma/client";

/** requests: PENDING (any date, so stale ones stay visible) · upcoming: active future · past · cancelled/declined. */
export type BookingScope = "requests" | "upcoming" | "past" | "cancelled";

export async function listAdminBookings({ scope, status, q }: { scope: BookingScope; status?: BookingStatus; q?: string }, now: Date) {
  const where: Prisma.BookingWhereInput = {};
  if (scope === "requests") Object.assign(where, { status: "PENDING" });
  if (scope === "upcoming") Object.assign(where, { status: { in: ["PENDING", "CONFIRMED"] }, slotStart: { gte: now } });
  if (scope === "past") Object.assign(where, { status: { notIn: ["PENDING", "CANCELLED", "DECLINED"] }, slotStart: { lt: now } });
  if (scope === "cancelled") Object.assign(where, { status: { in: ["CANCELLED", "DECLINED"] } });
  if (status) where.status = status;
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }];
  return prisma.booking.findMany({
    where,
    include: { assignedTo: { select: { id: true, name: true, title: true } } },
    orderBy: { slotStart: scope === "past" || scope === "cancelled" ? "desc" : "asc" },
    take: 200,
  });
}

export async function pendingRequestCount() {
  return prisma.booking.count({ where: { status: "PENDING" } });
}

export async function newInquiryCount() {
  return prisma.inquiry.count({ where: { status: "NEW" } });
}
