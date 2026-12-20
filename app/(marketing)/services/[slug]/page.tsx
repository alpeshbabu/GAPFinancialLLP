import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cta, industries as industryList } from "@/content/site";
import { SERVICE_SLUG_LIST } from "@/content/schemas";
import { Callout, CheckList, CtaBand, Eyebrow, PageHero, ServiceCard } from "@/components/marketing/blocks";
import { Faq } from "@/components/marketing/faq";
import { breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/components/marketing/json-ld";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getService } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICE_SLUG_LIST.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const s = getService((await params).slug);
  if (!s) return {};
  return {
    title: s.seo.title,
    description: s.seo.description,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: { title: s.seo.title, description: s.seo.description, url: `/services/${s.slug}` },
  };
}

const SECTIONS = [
  { id: "who", label: "Who it's for" },
  { id: "included", label: "Included" },
  { id: "process", label: "Process" },
  { id: "deliverables", label: "Deliverables" },
  { id: "tools", label: "Tools" },
  { id: "faq", label: "FAQ" },
];

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) notFound();
  const { default: Body } = await import(`@/content/services/${slug}.mdx`);
  const related = s.relatedServices.map((r) => getService(r)!).filter(Boolean);
  const relatedIndustries = s.relatedIndustries.map((i) => industryList.find((x) => x.slug === i)!).filter(Boolean);
  const bookHref = `/book?service=${s.slug}`;

  return (
    <>
      <PageHero breadcrumb={[{ label: "Home", href: "/" }, { label: "Services", href: "/services" }, { label: s.title }]} eyebrow="Service" title={s.title} body={s.outcome}>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link href={bookHref} className={buttonVariants({ size: "lg" })}>
            Book a consultation about {s.title}
          </Link>
          <span className="text-sm text-slate">{cta.meta}</span>
        </div>
      </PageHero>

      <div className="container-content grid gap-12 py-14 lg:grid-cols-12 lg:py-20">
        <aside className="hidden lg:col-span-3 lg:block">
          <nav aria-label="On this page" className="sticky top-28">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-deep">On this page</p>
            <ul className="mt-4 space-y-2 border-l border-line">
              {SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="-ml-px block border-l-2 border-transparent pl-4 text-[15px] text-slate hover:border-green hover:text-green">
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="space-y-16 lg:col-span-9">
          <div className="prose-gap">
            <Body />
          </div>

          <section id="who" aria-labelledby="who-h" className="scroll-mt-28">
            <h2 id="who-h" className="text-3xl">Who this is for</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {s.whoFor.map((w) => (
                <li key={w} className="rounded-[12px] border border-line bg-white p-5 text-[15px] leading-relaxed">
                  {w}
                </li>
              ))}
            </ul>
          </section>

          <section id="included" aria-labelledby="included-h" className="scroll-mt-28">
            <h2 id="included-h" className="text-3xl">What&apos;s included</h2>
            <div className="mt-6 grid gap-8 md:grid-cols-2">
              {s.included.map((g) => (
                <div key={g.group}>
                  <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-brass-deep">{g.group}</h3>
                  <CheckList className="mt-4" items={g.items} />
                </div>
              ))}
            </div>
            {s.scopeNote && (
              <div className="mt-8">
                <Callout>
                  <strong>Scope note: </strong>
                  {s.scopeNote}
                </Callout>
              </div>
            )}
          </section>

          <section id="process" aria-labelledby="process-h" className="scroll-mt-28">
            <h2 id="process-h" className="text-3xl">How it works</h2>
            <ol className="mt-6 space-y-4">
              {s.process.map((p, i) => (
                <li key={p.title} className="flex gap-5 rounded-[12px] border border-line p-5">
                  <span className="tabular flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-white">{i + 1}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg">{p.title}</h3>
                      {p.cadence && <Badge tone="green">{p.cadence}</Badge>}
                    </div>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-slate">{p.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="deliverables" aria-labelledby="deliverables-h" className="scroll-mt-28">
            <h2 id="deliverables-h" className="text-3xl">Deliverables you receive</h2>
            <div className="mt-6 rounded-[12px] bg-sand p-6 md:p-8">
              <CheckList items={s.deliverables} />
            </div>
          </section>

          <section id="tools" aria-labelledby="tools-h" className="scroll-mt-28">
            <h2 id="tools-h" className="text-3xl">Tools we work in</h2>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {s.tools.map((t) => (
                <li key={t} className="rounded-full border border-line px-4 py-2 text-[15px] text-ink">
                  {t}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="related-h">
            <h2 id="related-h" className="text-3xl">Related services</h2>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <ServiceCard href={`/services/${r.slug}`} name={r.title} summary={r.summary} icon={r.icon} />
                </li>
              ))}
            </ul>
            {relatedIndustries.length > 0 && (
              <div className="mt-8">
                <Eyebrow>Industries we often do this for</Eyebrow>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {relatedIndustries.map((i) => (
                    <li key={i.slug}>
                      <Link href={`/industries/${i.slug}`} className="inline-block rounded-full bg-sand px-4 py-2 text-[15px] hover:text-green">
                        {i.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section id="faq" aria-labelledby="faq-h" className="scroll-mt-28">
            <h2 id="faq-h" className="text-3xl">FAQ</h2>
            <div className="mt-6">
              <Faq items={s.faq} />
            </div>
          </section>
        </div>
      </div>

      <CtaBand href={bookHref} label={`Book a consultation about ${s.title}`} />
      <JsonLd data={faqJsonLd(s.faq)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", href: "/" },
          { name: "Services", href: "/services" },
          { name: s.title, href: `/services/${s.slug}` },
        ])}
      />
    </>
  );
}
