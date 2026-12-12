import type { Metadata } from "next";
import type { ComponentType } from "react";
import { Callout, PageHero } from "@/components/marketing/blocks";
import { getLegalPage } from "@/lib/content";

export function legalMetadata(slug: string): Metadata {
  const p = getLegalPage(slug);
  return { title: `${p.title} | GAP Financial`, description: p.description, alternates: { canonical: `/${slug}` } };
}

export function LegalPage({ slug, Body }: { slug: string; Body: ComponentType }) {
  const p = getLegalPage(slug);
  return (
    <>
      <PageHero breadcrumb={[{ label: "Home", href: "/" }, { label: p.title }]} title={p.title}>
        <p className="mt-4 text-sm text-slate">
          Last updated{" "}
          <time dateTime={p.updated.toISOString()}>
            {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(p.updated)}
          </time>
        </p>
      </PageHero>
      <div className="container-content grid gap-10 py-14 lg:grid-cols-12 lg:py-20">
        {p.headings.length >= 4 && (
          <nav aria-label="Contents" className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-deep">Contents</p>
              <ol className="mt-3 space-y-2 text-[15px]">
                {p.headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-slate hover:text-green">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
        <div className={p.headings.length >= 4 ? "lg:col-span-9" : "lg:col-span-12"}>
          {p.requiresReview && (
            <div className="mb-8 max-w-[72ch]">
              <Callout tone="warning">Draft — requires principal and legal review before launch.</Callout>
            </div>
          )}
          <div className="prose-gap">
            <Body />
          </div>
        </div>
      </div>
    </>
  );
}
