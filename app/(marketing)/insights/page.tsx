import type { Metadata } from "next";
import { INSIGHT_CATEGORIES, INSIGHT_CATEGORY_LABELS } from "@/content/schemas";
import { CtaBand, PageHero } from "@/components/marketing/blocks";
import { InsightsList } from "@/components/marketing/insights-list";
import { listInsights } from "@/lib/insights";

export const metadata: Metadata = {
  title: "Insights — Practical Accounting & Tax Articles | GAP Financial",
  description:
    "Plain-English articles on tax planning, bookkeeping, payroll, CFO strategy and business setup for small and mid-sized business owners.",
  alternates: { canonical: "/insights" },
};

export default async function InsightsPage() {
  const items = (await listInsights()).map((i) => ({
    slug: i.slug,
    title: i.title,
    description: i.description,
    date: i.date.toISOString(),
    category: i.category,
    readingMinutes: i.readingMinutes,
    draft: i.draft,
  }));
  const categories = INSIGHT_CATEGORIES.map((c) => ({ value: c, label: INSIGHT_CATEGORY_LABELS[c] }));
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Insights" }]}
        eyebrow="Insights"
        title="Practical reading for business owners."
        body="Short, specific articles on the accounting and tax questions we hear most. General information — not advice for your situation."
      />
      <section className="section">
        <div className="container-content">
          <InsightsList items={items} categories={categories} />
        </div>
      </section>
      <CtaBand />
    </>
  );
}
