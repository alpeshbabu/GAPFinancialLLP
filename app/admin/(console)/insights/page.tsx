import Link from "next/link";
import { Plus } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { INSIGHT_CATEGORIES, INSIGHT_CATEGORY_LABELS } from "@/content/schemas";
import { getInsights } from "@/lib/content";
import { prisma } from "@/lib/db";

const categoryLabel = (c: string) => ((INSIGHT_CATEGORIES as readonly string[]).includes(c) ? INSIGHT_CATEGORY_LABELS[c as (typeof INSIGHT_CATEGORIES)[number]] : c);
const fmt = (d: Date) => d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium" });

export default async function AdminInsightsPage() {
  const rows = await prisma.insight.findMany({ orderBy: { updatedAt: "desc" }, include: { author: { select: { name: true } } } });
  const files = getInsights({ includeDrafts: true });
  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights"
        description="Write and publish articles for the Insights section. Staff can draft; only the owner publishes."
        actions={
          <Link href="/admin/insights/new" className={buttonVariants({})}>
            <Plus className="size-4" aria-hidden />
            New article
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState>No articles written in the admin yet.</EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-[12px] border border-line bg-white" data-testid="admin-insights">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/insights/${r.id}`} className="font-medium text-ink hover:text-green">
                  {r.title}
                </Link>
                <p className="text-sm text-slate">
                  {categoryLabel(r.category)} · Updated {fmt(r.updatedAt)}
                  {r.author ? ` by ${r.author.name}` : ""}
                </p>
              </div>
              {r.status === "PUBLISHED" ? <Badge tone="green">Published</Badge> : <Badge tone="warning">Draft</Badge>}
            </li>
          ))}
        </ul>
      )}
      {files.length > 0 && (
        <section aria-labelledby="file-articles">
          <h2 id="file-articles" className="font-display text-base font-semibold text-ink">
            Articles managed in code
          </h2>
          <p className="mt-1 text-sm text-slate">These live in the website&apos;s files (content/insights). Ask your developer to change or publish them.</p>
          <ul className="mt-3 divide-y divide-line rounded-[12px] border border-line bg-white">
            {files.map((f) => (
              <li key={f.slug} className="flex flex-wrap items-center gap-4 p-4 text-sm">
                <span className="min-w-0 flex-1 text-ink">{f.title}</span>
                {f.draft ? <Badge tone="warning">Draft</Badge> : <Badge tone="green">Published</Badge>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
