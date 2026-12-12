import "server-only";
import { INSIGHT_CATEGORIES, SERVICE_SLUG_LIST, type InsightFrontmatter } from "@/content/schemas";
import { getInsights, includeDrafts, readingMinutes, type Insight as FileInsight } from "@/lib/content";
import { prisma } from "@/lib/db";

/** An article from either source: an MDX file in content/insights, or one written in the admin. */
export type PublicInsight = FileInsight & { source: "file" | "db"; body?: string };

type Category = InsightFrontmatter["category"];
type ServiceSlug = InsightFrontmatter["relatedServices"][number];

async function dbInsights(drafts: boolean): Promise<PublicInsight[]> {
  const rows = await prisma.insight
    .findMany({ where: drafts ? {} : { status: "PUBLISHED" }, orderBy: { updatedAt: "desc" } })
    .catch(() => []); // DB unreachable (e.g. CI build) → file-based articles only
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    description: r.description,
    date: r.publishedAt ?? r.updatedAt,
    category: ((INSIGHT_CATEGORIES as readonly string[]).includes(r.category) ? r.category : "tax") as Category,
    relatedServices: r.relatedServices.filter((s): s is ServiceSlug => (SERVICE_SLUG_LIST as readonly string[]).includes(s)),
    draft: r.status !== "PUBLISHED",
    readingMinutes: readingMinutes(r.body),
    source: "db" as const,
    body: r.body,
  }));
}

/** All public articles, newest first. Drafts only in development (US-5.1). A file wins a slug clash. */
export async function listInsights(opts: { includeDrafts?: boolean } = {}): Promise<PublicInsight[]> {
  const drafts = opts.includeDrafts ?? includeDrafts();
  const files: PublicInsight[] = getInsights({ includeDrafts: drafts }).map((i) => ({ ...i, source: "file" }));
  const taken = new Set(files.map((f) => f.slug));
  const fromDb = (await dbInsights(drafts)).filter((d) => !taken.has(d.slug));
  return [...files, ...fromDb].sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function findInsight(slug: string): Promise<PublicInsight | undefined> {
  return (await listInsights()).find((i) => i.slug === slug);
}

/** Slugs used by MDX files: the admin can't reuse them. */
export function fileInsightSlugs(): string[] {
  return getInsights({ includeDrafts: true }).map((i) => i.slug);
}
