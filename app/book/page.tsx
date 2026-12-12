import type { Metadata } from "next";
import { about } from "@/content/about";
import { booking, services } from "@/content/site";
import { BookingFlow } from "@/components/booking/booking-flow";
import { serviceEnumFromSlug } from "@/lib/validation/common";

export const metadata: Metadata = {
  title: "Book a Free Consultation | GAP Financial",
  description: "Pick a time for a free 60-minute video consultation with Gayatri Patel, CPA. See open times in your own time zone and book instantly.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const sp = await searchParams;
  const preselected = serviceEnumFromSlug(typeof sp.service === "string" ? sp.service : undefined);
  return (
    <section className="bg-white">
      <div className="container-content py-10 md:py-14">
        <h1 className="text-4xl md:text-5xl">{booking.title}</h1>
        <p className="mt-3 text-lg text-slate">{booking.meta}</p>
        <div className="mt-10">
          <BookingFlow
            services={services.map((s) => ({ value: s.enum, label: s.name }))}
            preselected={preselected}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
            advisor={{ name: booking.advisorName, role: booking.advisorRole, photo: about.principal.photo, expect: booking.expect }}
          />
        </div>
      </div>
    </section>
  );
}
