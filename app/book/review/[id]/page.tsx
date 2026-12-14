import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewRequest } from "@/components/booking/review-request";
import { getSettings } from "@/lib/booking/service";
import { verifyDecisionToken } from "@/lib/booking/tokens";
import { prisma } from "@/lib/db";
import { ENTITY_TYPE_LABELS, REVENUE_BAND_LABELS } from "@/lib/validation/common";

export const metadata: Metadata = {
  title: "Review consultation request | GAP Financial",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

/** Firm review page reached from the alert email: confirm or decline a PENDING request. Token-gated, no sign-in (FR-9). */
export default async function ReviewRequestPage({ params, searchParams }: PageProps<"/book/review/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  if (!verifyDecisionToken(id, token)) notFound();

  const [b, settings] = await Promise.all([prisma.booking.findUnique({ where: { id } }), getSettings()]);
  if (!b) notFound();

  return (
    <section className="bg-sand">
      <div className="container-content py-14 md:py-20">
        <ReviewRequest
          token={token}
          initialAction={sp.action === "decline" ? "decline" : "confirm"}
          firmTimezone={settings.timezone}
          booking={{
            id: b.id,
            status: b.status,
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
