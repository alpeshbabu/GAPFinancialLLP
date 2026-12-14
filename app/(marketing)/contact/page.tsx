import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { firm, services } from "@/content/site";
import { PageHero } from "@/components/marketing/blocks";
import { ContactForm } from "@/components/marketing/contact-form";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Contact GAP Financial",
  description: "Questions about bookkeeping, payroll, tax or CFO services? Send GAP Financial a message — we reply within one business day.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const site = await getSiteSettings();
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        eyebrow="Contact"
        title="Ask us anything."
        body={`Not ready to book? Send a question and we'll get back to you. ${firm.replyPromise}`}
      />
      <section className="section">
        <div className="container-content grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm services={services.map((s) => ({ value: s.enum, label: s.name }))} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""} />
          </div>
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-[12px] border border-line p-6">
              <h2 className="text-xl">Contact details</h2>
              <ul className="mt-4 space-y-3 text-[15px]">
                <li className="flex gap-3">
                  <Mail className="mt-0.5 size-4 text-green" aria-hidden />
                  <a href={`mailto:${site.email}`} className="hover:text-green">
                    {site.email}
                  </a>
                </li>
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-4 text-green" aria-hidden />
                  <a href={site.phoneHref} className="hover:text-green">
                    {site.phone}
                  </a>
                </li>
                <li className="flex gap-3">
                  <Clock className="mt-0.5 size-4 text-green" aria-hidden />
                  {site.hours}
                </li>
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 size-4 text-green" aria-hidden />
                  <address className="not-italic" data-testid="contact-address">
                    {firm.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                    <span className="block text-slate">{firm.serviceArea}</span>
                  </address>
                </li>
              </ul>
            </div>
            <div className="rounded-[12px] bg-sand p-6">
              <h2 className="text-xl">Prefer to talk?</h2>
              <p className="mt-2 text-[15px] text-slate">Pick a time for a free 60-minute video consultation.</p>
              <Link href="/book" className="mt-4 inline-flex items-center gap-1.5 font-medium text-green">
                Book a free consultation <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
