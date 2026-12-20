import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { INDUSTRY_SLUG_LIST } from "@/content/schemas";
import { CtaBand, PageHero, ServiceCard } from "@/components/marketing/blocks";
import { breadcrumbJsonLd, JsonLd } from "@/components/marketing/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { getIndustry, getService } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return INDUSTRY_SLUG_LIST.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const i = getIndustry((await params).slug);
  if (!i) return {};
  return {
    title: i.seo.title,
    description: i.seo.description,
    alternates: { canonical: `/industries/${i.slug}` },
    openGraph: { title: i.seo.title, description: i.seo.description, url: `/industries/${i.slug}` },
  };
}

export default async function IndustryPage({ params }: PageProps<"/industries/[slug]">) {
  const { slug } = await params;
  const ind = getIndustry(slug);
  if (!ind) notFound();
  const { default: Body } = await import(`@/content/industries/${slug}.mdx`);
  const related = ind.relatedServices.map((s) => getService(s)!).filter(Boolean);

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Industries", href: "/industries" }, { label: ind.name }]}
        eyebrow="Industry"
        title={ind.name}
        body={ind.summary}
      >
        <div className="mt-8">
          <Link href="/book" className={buttonVariants({ size: "lg" })}>
            Book a free consultation
          </Link>
        </div>
      </PageHero>

      <div className="container-content space-y-16 py-14 lg:py-20">
        <div className="prose-gap">
          <Body />
        </div>

        <section aria-labelledby="challenges-h" data-testid="industry-challenges">
          <h2 id="challenges-h" className="text-3xl">Challenges we see in {ind.name.toLowerCase()}</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {ind.challenges.map((c) => (
              <li key={c.title} className="rounded-[12px] border border-line p-6">
                <h3 className="text-lg">{c.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate">{c.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="help-h">
          <h2 id="help-h" className="text-3xl">How GAP Financial helps</h2>
          <ul className="mt-6 divide-y divide-line rounded-[12px] border border-line">
            {ind.howWeHelp.map((h) => {
              const svc = getService(h.service)!;
              return (
                <li key={h.service} className="grid gap-2 p-6 md:grid-cols-3 md:gap-8">
                  <Link href={`/services/${svc.slug}`} className="inline-flex items-center gap-1.5 font-medium text-green">
                    {svc.title} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <p className="text-[15px] leading-relaxed text-slate md:col-span-2">{h.body}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="kpis-h" data-testid="industry-kpis" className="rounded-[12px] bg-sand p-6 md:p-10">
          <h2 id="kpis-h" className="text-3xl">Industry KPIs we report</h2>
          <dl className="mt-6 grid gap-6 md:grid-cols-2">
            {ind.kpis.map((k) => (
              <div key={k.name} className="border-t border-brass/60 pt-4">
                <dt className="font-display text-lg text-ink">{k.name}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-slate">{k.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="rel-h">
          <h2 id="rel-h" className="text-3xl">Relevant services</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug}>
                <ServiceCard href={`/services/${r.slug}`} name={r.title} summary={r.summary} icon={r.icon} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <CtaBand />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", href: "/" },
          { name: "Industries", href: "/industries" },
          { name: ind.name, href: `/industries/${ind.slug}` },
        ])}
      />
    </>
  );
}
