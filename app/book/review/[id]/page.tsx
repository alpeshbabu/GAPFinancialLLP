import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewRequest } from "@/components/booking/review-request";
import { getSettings } from "@/lib/booking/service";
import { findActiveMember } from "@/lib/booking/team";
import { verifyDecisionToken } from "@/lib/booking/tokens";
import { prisma } from "@/lib/db";
import { ENTITY_TYPE_LABELS, REVENUE_BAND_LABELS } from "@/lib/validation/common";

export const metadata: Metadata = {
  title: "Review consultation request | GAP Financial",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

/**
 * A team member's review page reached from their alert email: confirm (and take) or decline a PENDING
 * request. Token-gated and bound to that member, no sign-in (FR-9).
 */
export default async function ReviewRequestPage({ params, searchParams }: PageProps<"/book/review/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const userId = typeof sp.u === "string" ? sp.u : "";
  if (!verifyDecisionToken(id, userId, token)) notFound();

  const [b, settings, member] = await Promise.all([
    prisma.booking.findUnique({ where: { id }, include: { assignedTo: { select: { id: true, name: true } } } }),
    getSettings(),
    findActiveMember(userId),
  ]);
  if (!b || !member) notFound();

  return (
    <section className="bg-sand">
      <div className="container-content py-14 md:py-20">
        <ReviewRequest
          token={token}
          reviewer={{ id: member.id, name: member.name }}
          initialAction={sp.action === "decline" ? "decline" : "confirm"}
          firmTimezone={settings.timezone}
          booking={{
            id: b.id,
            status: b.status,
            assignedTo: b.assignedTo?.name ?? null,
            name: b.name,
            email: b.email,
            phone: b.phone,
            company: b.company,
            serviceInterest: b.serviceInterest,
            message: b.message,
            slotStart: b.slotStart.toISOString(),
            slotEnd: b.slotEnd.toISOString(),
            clientTimezone: b.clientTimezone,
            revenueBand: b.revenueBand ? REVENUE_BAND_LABELS[b.revenueBand] : null,
            entityType: b.entityType ? ENTITY_TYPE_LABELS[b.entityType] : null,
            createdAt: b.createdAt.toISOString(),
          }}
        />
      </div>
    </section>
  );
}
