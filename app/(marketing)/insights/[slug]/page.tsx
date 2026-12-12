import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INSIGHT_CATEGORY_LABELS } from "@/content/schemas";
import { Callout, CtaBand, PageHero, ServiceCard } from "@/components/marketing/blocks";
import { articleJsonLd, JsonLd } from "@/components/marketing/json-ld";
import { Badge } from "@/components/ui/badge";
import { MarkdownBody } from "@/components/marketing/markdown-body";
import { getService } from "@/lib/content";
import { findInsight, listInsights } from "@/lib/insights";

// Articles published from the admin after a deploy render on first request, then stay cached.
export const dynamicParams = true;

export async function generateStaticParams() {
  // Drafts are excluded in production builds, so their URLs 404 (US-5.1).
  return (await listInsights()).map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const a = await findInsight((await params).slug);
  if (!a) return {};
  return {
    title: `${a.title} | GAP Financial`,
    description: a.description,
    alternates: { canonical: `/insights/${a.slug}` },
    openGraph: { type: "article", title: a.title, description: a.description, publishedTime: a.date.toISOString() },
    ...(a.draft ? { robots: { index: false } } : {}),
  };
}

export default async function InsightPage({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params;
  const a = await findInsight(slug);
  if (!a) notFound();
  const FileBody = a.source === "file" ? (await import(`@/content/insights/${slug}.mdx`)).default : null;
  const related = a.relatedServices.map((s) => getService(s)!).filter(Boolean);

  return (
    <>
      <PageHero breadcrumb={[{ label: "Home", href: "/" }, { label: "Insights", href: "/insights" }, { label: a.title }]} title={a.title} body={a.description}>
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate">
          <Badge tone="brass">{INSIGHT_CATEGORY_LABELS[a.category]}</Badge>
          {a.draft && <Badge tone="warning">Draft — not published</Badge>}
          <time dateTime={a.date.toISOString()}>
            {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(a.date)}
          </time>
          <span aria-hidden>·</span>
          <span>{a.readingMinutes} min read</span>
        </div>
      </PageHero>
      <article className="container-content py-14 lg:py-20">
        <div className="prose-gap mx-auto">
          {FileBody ? <FileBody /> : <MarkdownBody source={a.body ?? ""} />}
        </div>
        <div className="mx-auto mt-12 max-w-[72ch] space-y-10">
          <div data-testid="article-disclaimer">
            <Callout>
              <strong>Disclaimer: </strong>This article is general information, not tax or legal advice for your situation. Tax rules change and
              depend on your facts. Reading it does not create an accountant–client relationship. Talk to a qualified professional before acting.
            </Callout>
          </div>
          <section aria-labelledby="related-h">
            <h2 id="related-h" className="text-2xl">Related services</h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              {related.map((s) => (
                <li key={s.slug}>
                  <ServiceCard href={`/services/${s.slug}`} name={s.title} summary={s.summary} icon={s.icon} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>
      <CtaBand />
      <JsonLd data={articleJsonLd(a)} />
    </>
  );
}
