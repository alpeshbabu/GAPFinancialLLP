import type { Metadata } from "next";
import { prepareByService } from "@/content/site";
import { BookingConfirmed } from "@/components/booking/booking-confirmed";

export const metadata: Metadata = {
  title: "You're booked | GAP Financial",
  robots: { index: false },
};

export default function ConfirmedPage() {
  return (
    <section className="bg-sand">
      <div className="container-content py-14 md:py-20">
        <BookingConfirmed prepare={prepareByService} />
      </div>
    </section>
  );
}
