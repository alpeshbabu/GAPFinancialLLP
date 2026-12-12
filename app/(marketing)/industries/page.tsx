import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CtaBand, PageHero } from "@/components/marketing/blocks";
import { IndustryIcon } from "@/components/marketing/icons";
import { getIndustries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Industries We Serve | GAP Financial",
  description:
    "Accounting, payroll and CFO services for manufacturing, construction, real estate, retail and e-commerce, healthcare practices, nonprofits and hospitality.",
  alternates: { canonical: "/industries" },
};

export default function IndustriesPage() {
  const industries = getIndustries();
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Industries" }]}
        eyebrow="Industries"
        title="Accounting that speaks your industry's language."
        body="Every industry keeps score differently — WIP schedules in construction, prime cost in restaurants, standard cost variances in manufacturing. We report the numbers that matter in yours."
      />
      <section className="section">
        <div className="container-content">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="industry-cards">
            {industries.map((i) => (
              <li key={i.slug}>
                <article className="group relative flex h-full flex-col rounded-[12px] border border-line p-6 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex size-11 items-center justify-center rounded-lg bg-sand text-green">
                    <IndustryIcon slug={i.slug} className="size-5" />
                  </span>
                  <h2 className="mt-5 text-xl">{i.name}</h2>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-slate">{i.summary}</p>
                  <Link href={`/industries/${i.slug}`} className="mt-5 inline-flex items-center gap-1.5 font-medium text-green after:absolute after:inset-0">
                    Learn more<span className="sr-only"> about {i.name}</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
