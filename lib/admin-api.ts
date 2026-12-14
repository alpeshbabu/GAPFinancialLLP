import "server-only";
import { apiError } from "@/lib/api";
import { getAdminSession, type AdminSession } from "@/lib/auth";
import type { Booking, Inquiry } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getSettings, isActiveStatus } from "@/lib/booking/service";
import { memberLabel } from "@/lib/booking/team";
import { isOwner } from "@/lib/permissions";

/**
 * Wraps an admin route handler: 401 unless an active staff/owner session exists;
 * 403 when `ownerOnly` and the user is STAFF.
 */
export function withAdmin<C>(
  handler: (req: Request, ctx: C, admin: AdminSession) => Promise<Response>,
  opts: { ownerOnly?: boolean } = {},
) {
  return async (req: Request, ctx: C): Promise<Response> => {
    const admin = await getAdminSession(req.headers);
    if (!admin) return apiError(401, "UNAUTHORIZED", "Sign in required.");
    if (opts.ownerOnly && !isOwner(admin)) return apiError(403, "FORBIDDEN", "Only the firm owner can do this.");
    return handler(req, ctx, admin);
  };
}

type Assignee = { id: string; name: string; title: string | null } | null;
const assigneeSelect = { id: true, name: true, title: true } as const;

/** AdminBooking shape (openapi.yaml). Pass `assignedTo` (via `include`) to avoid a lookup per row. */
export async function toAdminBooking(b: Booking & { assignedTo?: Assignee }, now = new Date()) {
  const s = await getSettings();
  const assignee: Assignee =
    b.assignedTo !== undefined ? b.assignedTo : b.assignedToId ? await prisma.user.findUnique({ where: { id: b.assignedToId }, select: assigneeSelect }) : null;
  return {
    id: b.id,
    slotStart: b.slotStart.toISOString(),
    slotEnd: b.slotEnd.toISOString(),
    status: b.status,
    name: b.name,
    serviceInterest: b.serviceInterest,
    canModify: isActiveStatus(b.status) && b.slotStart > now,
    confirmedAt: b.confirmedAt?.toISOString(),
    assignedTo: assignee ? { id: assignee.id, name: assignee.name, label: memberLabel(assignee) } : undefined,
    declineReason: b.declineReason ?? undefined,
    email: b.email,
    phone: b.phone ?? undefined,
    company: b.company ?? undefined,
    revenueBand: b.revenueBand ?? undefined,
    entityType: b.entityType ?? undefined,
    message: b.message ?? undefined,
    clientTimezone: b.clientTimezone,
    emailStatus: b.emailStatus,
    cancelReason: b.cancelReason ?? undefined,
    cancelledBy: b.cancelledBy ?? undefined,
    createdAt: b.createdAt.toISOString(),
    meetingUrl: s.meetingUrl || process.env.MEETING_URL || undefined,
  };
}

export function toInquiry(i: Inquiry) {
  return {
    id: i.id,
    name: i.name,
    email: i.email,
    phone: i.phone ?? undefined,
    company: i.company ?? undefined,
    serviceInterest: i.serviceInterest,
    message: i.message,
    status: i.status,
    emailStatus: i.emailStatus,
    createdAt: i.createdAt.toISOString(),
  };
}
