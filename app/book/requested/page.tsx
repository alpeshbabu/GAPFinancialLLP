import type { Metadata } from "next";
import { bookingRequested, prepareByService } from "@/content/site";
import { BookingRequested } from "@/components/booking/booking-requested";

export const metadata: Metadata = {
  title: "Request received | GAP Financial",
  robots: { index: false },
};

export default function RequestedPage() {
  return (
    <section className="bg-sand">
      <div className="container-content py-14 md:py-20">
        <BookingRequested copy={bookingRequested} prepare={prepareByService} />
      </div>
    </section>
  );
}
