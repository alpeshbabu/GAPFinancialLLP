import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { firm } from "@/content/site";
import { ManageBooking } from "@/components/booking/manage-booking";
import { toManagedBooking } from "@/lib/booking/managed";
import { findByToken, getSettings } from "@/lib/booking/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage your booking | GAP Financial",
  robots: { index: false, follow: false },
};

export default async function ManagePage({ params }: PageProps<"/book/manage/[token]">) {
  const { token } = await params;
  const booking = await findByToken(token);
  if (!booking) notFound();
  const settings = await getSettings();
  const managed = toManagedBooking(booking, settings, new Date());
  return (
    <section className="bg-sand">
      <div className="container-content py-12 md:py-16">
        <ManageBooking
          token={token}
          initial={managed}
          firmEmail={firm.email}
          firmTimezone={settings.timezone}
          cutoffHours={settings.cancelCutoffHours}
          rebookHref={`/book?service=${booking.serviceInterest.toLowerCase().replace(/_/g, "-")}`}
        />
      </div>
    </section>
  );
}
