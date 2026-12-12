import type { Metadata } from "next";
import { CtaBand, PageHero, ServiceCard } from "@/components/marketing/blocks";
import { getServices } from "@/lib/content";

export const metadata: Metadata = {
  title: "Accounting, Payroll, CFO & Tax Services | GAP Financial",
  description:
    "Six services from one CPA firm: bookkeeping and monthly close, payroll, financial statements, fractional CFO, tax planning and new entity setup.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  const services = getServices();
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Services" }]}
        eyebrow="Services"
        title="Everything a growing business needs from its finance team."
        body="Start with one service or combine several. Each is delivered on a written schedule, with clear deliverables and a fixed monthly fee scoped after a free consultation."
      />
      <section className="section">
        <div className="container-content">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="services-list">
            {services.map((s) => (
              <li key={s.slug}>
                <ServiceCard href={`/services/${s.slug}`} name={s.title} summary={s.summary} icon={s.icon} cta="Learn more" />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
